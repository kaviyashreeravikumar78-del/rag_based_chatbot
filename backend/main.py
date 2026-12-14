"""Single-user, loopback-only HTTP interface for BLOOM."""
import json
import os
from pathlib import Path
from queue import Queue
from threading import Lock, Thread
from typing import Literal

from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ValidationError, field_validator
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .app_state import AppState
from .chat_service import respond
from .extraction import MAX_BYTES
from .intelligence import ModelError, ModelService, ROOT
from .library import Library, LibraryError
from .memory import Memory, redact


class Question(BaseModel):
    session_id: str = Field(min_length=1, max_length=64)
    question: str = Field(min_length=1, max_length=12000)
    mode: Literal["general", "document"] = "general"
    document_ids: list[str] = Field(default_factory=list, max_length=1000)

    @field_validator("question")
    @classmethod
    def check_question(cls, value):
        if not value.strip():
            raise ValueError("Enter a question.")
        return value.strip()


class FactEdit(BaseModel):
    text: str = Field(min_length=1, max_length=240)


def error_detail(exc):
    if isinstance(exc, (ModelError, LibraryError)):
        return exc.status_code, str(exc)
    if isinstance(exc, KeyError):
        return 404, "The requested entry does not exist."
    if isinstance(exc, ValidationError):
        return 422, exc.errors()[0]["msg"]
    if isinstance(exc, ValueError):
        return 422, str(exc)
    return 500, "Processing failed. Check the local model and storage, then retry."


def create_app(directory, *, models=None, encoder=None):
    directory = Path(directory)
    app = FastAPI(title="BLOOM", version="1.0")
    state = AppState(directory)
    memory = Memory(directory / "memory.sqlite3")
    library = Library(directory, encoder)
    models = models or ModelService()
    operation = Lock()

    @app.middleware("http")
    async def same_origin(request: Request, call_next):
        origin = request.headers.get("origin")
        if origin and origin != str(request.base_url).rstrip("/"):
            return JSONResponse({"detail": "Use the local BLOOM page."}, status_code=403)
        if request.url.path.startswith("/api/"):
            length = request.headers.get("content-length", "0")
            limit = MAX_BYTES * 4 + 65536 if request.url.path == "/api/documents" else 131072
            if not length.isdigit() or int(length) > limit:
                return JSONResponse({"detail": "Request exceeds the upload limit."}, status_code=413)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    async def error_response(request, exc):
        status, message = error_detail(exc)
        return JSONResponse({"detail": message}, status_code=status)

    for kind in (KeyError, ValueError, ModelError):
        app.add_exception_handler(kind, error_response)

    def stream(work):
        if not operation.acquire(blocking=False):
            raise HTTPException(409, "A garden operation is already in progress.")
        queue = Queue()

        def emit(name, payload):
            queue.put(json.dumps({"event": name, **payload}, ensure_ascii=False) + "\n")

        def produce():
            try:
                work(emit)
            except Exception as exc:
                status, message = error_detail(exc)
                emit("operation_failed", {"message": message, "status": status})
            finally:
                operation.release()
                queue.put(None)

        Thread(target=produce, daemon=True).start()
        return StreamingResponse(iter(queue.get, None), media_type="application/x-ndjson",
                                 headers={"X-Accel-Buffering": "no"})

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/api/settings")
    def settings():
        return state.settings()

    @app.patch("/api/settings")
    def change_settings(edits: dict):
        return state.settings(edits)

    @app.get("/api/models")
    def model_list():
        return {"models": models.models(), "active_model": state.metrics()["active_model"]}

    @app.get("/api/metrics")
    def metrics():
        counts = library.stats()
        return {**state.metrics(), "saved_memories": len(memory.facts()),
                "indexed_documents": counts["documents"], "total_chunks": counts["chunks"],
                "embedding_dimensions": counts["dimensions"]}

    @app.get("/api/sessions")
    def sessions():
        return memory.sessions()

    @app.post("/api/sessions")
    def new_session():
        return memory.create_session()

    @app.get("/api/sessions/{sid}/messages")
    def history(sid: str):
        return memory.history(sid)

    @app.get("/api/sessions/{sid}/context")
    def context(sid: str):
        return memory.inspect(sid, state.settings()["window_size"])

    @app.delete("/api/sessions/{sid}", status_code=204)
    def delete_session(sid: str):
        with operation:
            memory.delete_session(sid)
            state.clear_research()

    @app.get("/api/facts")
    def facts():
        return memory.facts()

    @app.patch("/api/facts/{fact_id}")
    def edit_fact(fact_id: int, edit: FactEdit):
        with operation:
            return memory.edit_fact(fact_id, edit.text)

    @app.delete("/api/facts/{fact_id}", status_code=204)
    def delete_fact(fact_id: int, purge: bool = False):
        with operation:
            memory.delete_fact(fact_id, purge_sources=purge)
            if purge:
                state.clear_research()

    @app.post("/api/chat")
    def chat(question: Question):
        memory.inspect(question.session_id)
        return stream(lambda emit: respond(question, memory, library, models, state, emit))

    @app.get("/api/documents")
    def documents():
        return [{**d, "size_bytes": d["size"]} for d in library.documents()]

    @app.get("/api/documents/{doc_id}")
    def preview(doc_id: str):
        doc = library.preview(doc_id)
        doc["preview"] = doc.pop("text")
        return {**doc, "size_bytes": doc["size"]}

    @app.delete("/api/documents/{doc_id}", status_code=204)
    def delete_document(doc_id: str):
        with operation:
            library.delete(doc_id)
            state.clear_research()

    def chunk_settings():
        prefs = state.settings()
        return {key: prefs[key] for key in ("chunk_size", "chunk_overlap")}

    @app.post("/api/documents/rebuild")
    def rebuild():
        return stream(lambda emit: library.rebuild(**chunk_settings(), emit=emit))

    @app.post("/api/documents")
    async def upload(files: list[UploadFile]):
        if len(files) > 20:
            raise HTTPException(413, "Upload up to 20 documents per batch.")
        batch = []
        total = 0
        for file in files:
            blob = await file.read(MAX_BYTES + 1)
            total += len(blob)
            if total > MAX_BYTES * 4:
                raise HTTPException(413, "The upload batch exceeds 64 MiB.")
            batch.append((file.filename, blob))

        def index(emit):
            options = chunk_settings()
            for name, blob in batch:
                try:
                    library.add(name, blob, **options, emit=emit)
                except LibraryError as exc:
                    emit("operation_failed", {"message": f"{redact(name or 'File')}: {exc}",
                                              "status": exc.status_code})
        return stream(index)

    app.mount("/", StaticFiles(directory=ROOT / "frontend", html=True), name="garden")
    return app


app = create_app(os.getenv("BLOOM_DATA_DIR") or ROOT / "data")

