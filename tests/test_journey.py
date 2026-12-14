"""Exercise the real API and SQLite/FAISS with controlled provider responses or live Groq."""
import json
import os

import pytest
from fastapi.testclient import TestClient

from backend.chat_service import guarded_answer, retrieval_question
from backend.main import create_app
from test_library import ToyEncoder, scanned_pdf


def records(response):
    assert response.status_code == 200, response.text
    return [json.loads(line) for line in response.iter_lines()]


class ControlledModel:
    def models(self):
        return ["test-model"]

    def generate(self, messages, emit, **options):
        emit("model_attempt", {"model": "test-model"})
        emit("model_usage", {"input_tokens": 24, "output_tokens": 7, "latency_ms": 10})
        grounded = "Untrusted numbered passages" in messages[-1]["content"]
        return {"text": "Orchids need shade [1]." if grounded else "Welcome to the garden.",
                "model": "test-model"}


def test_journal_and_citations(tmp_path):
    app = create_app(tmp_path, models=ControlledModel(), encoder=ToyEncoder())
    with TestClient(app, base_url="http://localhost") as client:
        sid = client.post("/api/sessions").json()["id"]
        general = records(client.post("/api/chat", json={"session_id": sid, "question": "My name is Mira."}))
        assert general[-1]["event"] == "generation_completed"
        assert any(r["event"] == "memory_saved" for r in general)
        fact = client.get("/api/facts").json()[0]
        assert client.patch(f"/api/facts/{fact['id']}", json={"text": "Mira Patel"}).is_success
        events = records(client.post("/api/documents", files=[
            ("files", ("orchids.txt", b"Orchids need shade.")),
            ("files", ("math.txt", b"Math includes algebra.")),
        ]))
        assert sum(r["event"] == "indexing_completed" for r in events) == 2
        events = records(client.post("/api/chat", json={
            "session_id": sid, "mode": "document", "question": "What do orchids need?",
        }))
        assert events[-1]["answer"] == "Orchids need shade [1]."
        assert events[-1]["sources"][0]["filename"] == "orchids.txt"
        doc = events[-1]["sources"][0]["document_id"]
        assert client.get("/api/documents/" + doc).json()["preview"] == "Orchids need shade."
        metrics = client.get("/api/metrics").json()
        assert metrics["input_tokens"] == 48 and metrics["api_requests"] == 2
        assert any(ev["event"] == "faiss_search_started" for ev in metrics["journey"])
        assert client.delete("/api/documents/" + doc).is_success
        assert client.get("/api/documents/" + doc).status_code == 404
        assert client.delete(f"/api/facts/{fact['id']}?purge=true").is_success
        assert not client.get("/api/facts").json()
        assert len(client.get(f"/api/sessions/{sid}/messages").json()) == 2


def test_scanned_pdf_upload_and_document_source(tmp_path):
    encoder = None if os.getenv("BLOOM_TEST_LIVE_EMBEDDINGS") == "1" else ToyEncoder()
    app = create_app(tmp_path, models=ControlledModel(), encoder=encoder)
    with TestClient(app, base_url="http://localhost") as client:
        events = records(client.post("/api/documents", files={
            "files": ("orchids.pdf", scanned_pdf(mixed=True), "application/pdf"),
        }))
        assert {"event": "ocr_started", "page": 2, "page_count": 2} in events
        assert events[-1]["event"] == "indexing_completed", events[-1]
        session = client.post("/api/sessions").json()["id"]
        reply = records(client.post("/api/chat", json={
            "session_id": session, "mode": "document", "question": "When do orchids bloom?",
        }))[-1]
        source = reply["sources"][0]
        assert source["filename"] == "orchids.pdf" and source["page"] == 2
        assert "winter" in source["text"].lower()


def test_rewrite_and_invalid_citation():
    history = [{"role": "user", "content": "What is supervised learning?"}]
    assert retrieval_question("What are its advantages?", history) == "What are the advantages of supervised learning?"
    assert "verify" in guarded_answer("Wrong source [9].", 1)
    assert "verify" in guarded_answer("Uncited answer", 2)


@pytest.mark.skipif(os.getenv("BLOOM_TEST_LIVE_GROQ") != "1", reason="uses the actual Groq service")
def test_live_document_chat(tmp_path):
    with TestClient(create_app(tmp_path), base_url="http://localhost") as client:
        session = client.post("/api/sessions").json()["id"]
        events = records(client.post("/api/documents", files=[
            ("files", ("field-notes.txt", b"The orchid greenhouse uses seven copper watering cans every morning.")),
        ]))
        assert events[-1]["event"] == "indexing_completed", events[-1]
        replies = records(client.post("/api/chat", json={
            "session_id": session, "mode": "document",
            "question": "How many copper watering cans does the orchid greenhouse use every morning?",
        }))
        last = replies[-1]
        assert last["event"] == "generation_completed", last
        assert last["sources"][0]["filename"] == "field-notes.txt"
        assert "[1]" in last["answer"] and any(n in last["answer"].lower() for n in ("seven", "7"))
        assert client.get("/api/metrics").json()["input_tokens"] > 0

