"""Transactional document storage and exact cosine search over local embeddings."""
import hashlib
import json
import sqlite3
from contextlib import closing, contextmanager
from datetime import datetime, timezone
from pathlib import Path
from threading import RLock
from uuid import uuid4

import faiss
import numpy as np

from .embeddings import MiniLM, split_parts
from .extraction import LibraryError, extract, safe_name


def silent(name, payload):
    pass


class Library:
    def __init__(self, directory, encoder=None):
        directory = Path(directory)
        directory.mkdir(parents=True, exist_ok=True)
        self.path = directory / "library.sqlite3"
        self.encoder = encoder or MiniLM()
        self.lock = RLock()
        self.index = None
        self.index_version = -1
        with self.connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS documents(
                    id TEXT PRIMARY KEY, filename TEXT, file_type TEXT, hash TEXT UNIQUE,
                    content BLOB, uploaded_at TEXT, page_count INTEGER, warnings TEXT);
                CREATE TABLE IF NOT EXISTS chunks(
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    document_id TEXT REFERENCES documents(id) ON DELETE CASCADE,
                    page INTEGER, section TEXT, text TEXT, vector BLOB);
                CREATE INDEX IF NOT EXISTS document_chunks ON chunks(document_id);
                CREATE TABLE IF NOT EXISTS revision(version INTEGER);
                INSERT INTO revision SELECT 0 WHERE NOT EXISTS(SELECT 1 FROM revision);
            """)

    @contextmanager
    def connect(self):
        with closing(sqlite3.connect(self.path, timeout=30)) as db:
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys=ON")
            with db:
                yield db

    def documents(self):
        with self.connect() as db:
            rows = db.execute("""SELECT d.id, filename, file_type, uploaded_at, page_count,
                length(content) size, warnings, count(c.id) chunk_count
                FROM documents d LEFT JOIN chunks c ON c.document_id=d.id
                GROUP BY d.id ORDER BY uploaded_at DESC""")
            return [{**dict(row), "warnings": json.loads(row["warnings"]), "status": "indexed"}
                    for row in rows]

    def stats(self):
        with self.connect() as db:
            row = db.execute("""SELECT (SELECT count(*) FROM documents) documents,
                                (SELECT count(*) FROM chunks) chunks""").fetchone()
            return {**dict(row), "dimensions": self.encoder.dimensions}

    def preview(self, document_id):
        with self.lock, self.connect() as db:
            doc = next((d for d in self.documents() if d["id"] == document_id), None)
            if not doc:
                raise LibraryError("Document not found.", 404)
            rows = db.execute("SELECT text FROM chunks WHERE document_id=? ORDER BY id LIMIT 15",
                              (document_id,))
            return {**doc, "text": "\n\n".join(r[0] for r in rows)[:6000]}

    def _encode(self, texts):
        try:
            vectors = np.array(self.encoder.encode(texts), dtype=np.float32, order="C", copy=True)
            if vectors.shape != (len(texts), self.encoder.dimensions) or not np.isfinite(vectors).all():
                raise ValueError
            if np.any(np.linalg.norm(vectors, axis=1) == 0):
                raise ValueError
            faiss.normalize_L2(vectors)
            return vectors
        except LibraryError:
            raise
        except Exception:
            raise LibraryError("Could not embed text with the local model.", 503) from None

    def _prepare(self, kind, content, size, overlap, emit):
        emit("extraction_started", {})
        parts, pages, warnings = extract(kind, content, emit)
        emit("extraction_completed", {"warnings": warnings, "page_count": pages})
        emit("chunking_started", {})
        chunks = split_parts(parts, self.encoder, size, overlap)
        emit("chunking_completed", {"count": len(chunks)})
        emit("embedding_started", {"count": len(chunks)})
        vectors = self._encode([chunk.text for chunk in chunks])
        emit("embedding_completed", {"count": len(chunks)})
        return pages, warnings, list(zip(chunks, vectors))

    @staticmethod
    def _save_chunks(db, doc_id, items):
        db.executemany("""INSERT INTO chunks(document_id,page,section,text,vector)
                       VALUES(?,?,?,?,?)""", ((doc_id, c.page, c.section, c.text, v.tobytes())
                                              for c, v in items))

    def _build_index(self, db, selected=None):
        # Persist the exact index components as typed SQLite rows. Rehydrate without pickle
        # or handing an opaque, potentially corrupted serialized index to native code.
        sql = "SELECT id,vector FROM chunks"
        if selected is not None:
            sql += " WHERE document_id IN (SELECT value FROM json_each(?))"
        rows = db.execute(sql, (json.dumps(selected),) if selected is not None else ()).fetchall()
        dim = self.encoder.dimensions
        index = faiss.IndexIDMap2(faiss.IndexFlatIP(dim))
        if rows:
            if any(len(row["vector"]) != dim * 4 for row in rows):
                raise LibraryError("Stored vector dimensions differ. Rebuild the index.", 409)
            matrix = np.stack([np.frombuffer(row["vector"], dtype=np.float32) for row in rows])
            if not np.isfinite(matrix).all():
                raise LibraryError("Invalid stored vectors. Rebuild the index.", 409)
            index.add_with_ids(matrix, np.array([row["id"] for row in rows], dtype=np.int64))
        return index

    def _publish(self, db):
        db.execute("UPDATE revision SET version=version+1")
        version = db.execute("SELECT version FROM revision").fetchone()[0]
        index = self._build_index(db)
        db.commit()
        self.index, self.index_version = index, version

    def add(self, filename, content, *, chunk_size=160, chunk_overlap=24, emit=silent):
        name, kind = safe_name(filename, content)
        digest = hashlib.sha256(content).hexdigest()
        doc_id = uuid4().hex
        emit("upload_started", {"filename": name})
        with self.lock, self.connect() as db:
            if db.execute("SELECT id FROM documents WHERE hash=?", (digest,)).fetchone():
                raise LibraryError("That document is already planted.", 409)
            pages, warnings, items = self._prepare(kind, content, chunk_size, chunk_overlap, emit)
            emit("indexing_started", {})
            try:
                db.execute("INSERT INTO documents VALUES(?,?,?,?,?,?,?,?)",
                           (doc_id, name, kind, digest, content, datetime.now(timezone.utc).isoformat(),
                            pages, json.dumps(warnings)))
            except sqlite3.IntegrityError:
                raise LibraryError("That document is already planted.", 409) from None
            self._save_chunks(db, doc_id, items)
            self._publish(db)
            result = next(d for d in self.documents() if d["id"] == doc_id)
        emit("indexing_completed", {"document": result})
        return result

    def delete(self, document_id):
        with self.lock, self.connect() as db:
            if not db.execute("DELETE FROM documents WHERE id=?", (document_id,)).rowcount:
                raise LibraryError("Document not found.", 404)
            self._publish(db)

    def rebuild(self, *, chunk_size=160, chunk_overlap=24, emit=silent):
        with self.lock, self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM chunks")
            for row in db.execute("SELECT id,file_type,content FROM documents"):
                pages, warnings, items = self._prepare(
                    row["file_type"], row["content"], chunk_size, chunk_overlap, emit)
                db.execute("UPDATE documents SET page_count=?, warnings=? WHERE id=?",
                           (pages, json.dumps(warnings), row["id"]))
                self._save_chunks(db, row["id"], items)
            self._publish(db)
        emit("indexing_completed", self.stats())

    def search(self, query, *, top_k=4, threshold=.25, document_ids=None, emit=silent):
        emit("retrieval_started", {})
        with self.lock, self.connect() as db:
            db.execute("BEGIN")
            version = db.execute("SELECT version FROM revision").fetchone()[0]
            if document_ids is not None:
                index = self._build_index(db, document_ids)
            else:
                if version != self.index_version:
                    self.index = self._build_index(db)
                    self.index_version = version
                index = self.index
            hits = []
            if index.ntotal:
                emit("query_embedding_started", {})
                vector = self._encode([query])
                emit("query_embedding_completed", {"dimensions": self.encoder.dimensions})
                emit("faiss_search_started", {})
                scores, ids = index.search(vector, min(top_k, index.ntotal))
                for score, chunk_id in zip(scores[0], ids[0]):
                    if score < threshold or chunk_id < 0:
                        continue
                    row = db.execute("""SELECT c.id chunk_id, document_id, filename, page, section, text
                                      FROM chunks c JOIN documents d ON c.document_id=d.id
                                      WHERE c.id=?""", (int(chunk_id),)).fetchone()
                    hits.append({**dict(row), "score": float(score)})
        emit("retrieval_completed", {"count": len(hits),
                                     "document_ids": list(dict.fromkeys(h["document_id"] for h in hits))})
        return hits

