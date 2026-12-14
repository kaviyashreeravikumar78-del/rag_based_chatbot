"""Compose document retrieval, bounded conversation context and Groq generation."""

import re
from time import perf_counter

from backend.memory import redact


INSUFFICIENT = "I couldn’t find enough evidence in the selected documents to answer that question."
CITATION = re.compile(r"\[(\d+)\]")
FOLLOW_UP = re.compile(
    r"\b(it|its|they|them|their|that|those|these|this|former|latter)\b|"
    r"^(?:and\b|what about\b|how about\b|tell me more\b|why\??$|explain further\b)", re.I,
)


def retrieval_question(question, recent):
    """Restore the topic of a follow-up using the previous explicit user question."""
    if not recent or not FOLLOW_UP.search(question):
        return question
    previous = [message["content"] for message in recent if message["role"] == "user"]
    if not previous:
        return question
    anchor = next((item for item in reversed(previous) if not FOLLOW_UP.search(item)), previous[-1])
    topic = re.sub(r"^(what (is|are)|how (do|does)|explain|describe|tell me about)\s+", "", anchor,
                   flags=re.I).strip(" ?.!")[:500]
    if not topic:
        return question
    # "What are its advantages?" becomes "What are the advantages of supervised learning?"
    possessive = re.fullmatch(r"(what (?:are|is)) (?:its|their) ([^?]+)\??", question, re.I)
    if possessive:
        return f"{possessive[1]} the {possessive[2]} of {topic}?"
    return f"{topic} — {question}"


def sources_for_ui(passages):
    return [{**item, "id": item.get("document_id"), "label": f"[{index}]"}
            for index, item in enumerate(passages, 1)]


def guarded_answer(text, count):
    references = CITATION.findall(text)
    if not references or any(int(label) not in range(1, count + 1) for label in references):
        return "I couldn’t verify a cited answer against the retrieved evidence."
    return text


def respond(request, memory, library, models, state, emit):
    settings = state.settings()
    session = request.session_id
    question = request.question.strip()
    document_mode = request.mode == "document"
    sources = []
    journey = []
    start = perf_counter()

    def event(name, payload=None):
        payload = dict(payload or {})
        if name in {"model_attempt", "model_fallback", "model_usage"}:
            state.model_event(name, payload)
        # Persist the route and timing. Full prompts and raw provider errors stay private.
        step = {"event": name, "elapsed_ms": round((perf_counter() - start) * 1000)}
        for key in ("query", "question", "model", "count", "dimensions", "input_tokens",
                    "output_tokens", "answer"):
            if key in payload:
                value = payload[key]
                step[key] = redact(value)[:1000] if isinstance(value, str) else value
        journey.append(step)
        emit(name, payload)

    event("question_received", {"question": redact(question)})
    try:
        passages = []
        if document_mode:
            recent = memory.inspect(session, settings["window_size"])["recent"]
            query = retrieval_question(question, recent)
            event("retrieval_query", {"query": redact(query)})
            clock = perf_counter()
            docs = library.documents()
            available = {doc["id"] for doc in docs}
            if set(request.document_ids) - available:
                raise ValueError("One of the selected documents has been removed.")
            if docs:
                passages = library.search(query, top_k=settings["top_k"], threshold=settings["threshold"],
                                          document_ids=request.document_ids or None, emit=event)
            else:
                event("retrieval_started")
                event("retrieval_completed", {"count": 0})
            state.retrieval_time(round((perf_counter() - clock) * 1000, 1))

        messages, admitted = memory.prompt(
            session, question, passages=passages, window_size=settings["window_size"],
            input_budget=settings["input_budget"], output_tokens=settings["output_budget"],
            document_mode=document_mode,
        )
        sources = sources_for_ui([{key: redact(value) if isinstance(value, str) else value
                                   for key, value in item.items()} for item in admitted])
        event("prompt_augmented", {"count": len(sources)})
        model = None
        if document_mode and not sources:
            answer = INSUFFICIENT
        else:
            event("generation_started")
            result = models.generate(messages, preferred=settings["preferred_model"] or None,
                                     temperature=settings["temperature"], output_tokens=settings["output_budget"],
                                     emit=event)
            model = result["model"]
            state.active_model(model)
            answer = guarded_answer(result["text"], len(sources)) if document_mode else result["text"]
        saved = memory.add_turn(session, question, answer, sources=sources, model=model)
        if saved:
            event("memory_saved", {"count": len(saved)})
        event("generation_completed", {"answer": redact(answer), "model": model, "sources": sources})
    except Exception:
        journey.append({"event": "operation_failed", "elapsed_ms": round((perf_counter() - start) * 1000)})
        raise
    finally:
        safe_sources = [{**s, "text": redact(s["text"]), "filename": redact(s["filename"])} for s in sources]
        state.save_research(session, journey, safe_sources)
