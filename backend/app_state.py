"""Preferences, cumulative usage and the most recent completed research journey."""

import json
import sqlite3
from contextlib import closing
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    preferred_model: str = Field(default="", max_length=128)
    window_size: int = Field(default=3, ge=1, le=24)
    input_budget: int = Field(default=4096, ge=512, le=32768)
    output_budget: int = Field(default=512, ge=64, le=4096)
    temperature: float = Field(default=0.5, ge=0, le=2)
    top_k: int = Field(default=4, ge=1, le=20)
    chunk_size: int = Field(default=160, ge=8, le=254)
    chunk_overlap: int = Field(default=24, ge=0, le=253)
    threshold: float = Field(default=0.25, ge=0, le=1)
    animations: bool = True
    graphics: Literal["full", "light"] = "full"
    reduced_motion: bool = False
    sound: bool = False

    @model_validator(mode="after")
    def check_budgets(self):
        if self.chunk_overlap >= self.chunk_size:
            raise ValueError("Set chunk overlap below chunk size.")
        if self.output_budget + 256 > self.input_budget:
            raise ValueError("Leave at least 256 tokens for the prompt after reserving the output.")
        return self


class AppState:
    def __init__(self, directory):
        directory.mkdir(parents=True, exist_ok=True)
        self.path = directory / "application.sqlite3"
        with closing(self.connection()) as db, db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS preferences (id INTEGER PRIMARY KEY, value TEXT);
                CREATE TABLE IF NOT EXISTS analytics (
                    id INTEGER PRIMARY KEY, api_requests INTEGER DEFAULT 0,
                    input_tokens INTEGER DEFAULT 0, output_tokens INTEGER DEFAULT 0,
                    fallback_count INTEGER DEFAULT 0, generation_latency_ms REAL DEFAULT 0,
                    retrieval_latency_ms REAL DEFAULT 0, active_model TEXT,
                    research TEXT DEFAULT '{}'
                );
                INSERT OR IGNORE INTO analytics(id) VALUES(1);
            """)

    def connection(self):
        db = sqlite3.connect(self.path, timeout=15)
        db.row_factory = sqlite3.Row
        return db

    def settings(self, edits=None):
        with closing(self.connection()) as db, db:
            if edits is not None:
                db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT value FROM preferences WHERE id=1").fetchone()
            values = json.loads(row["value"]) if row else {}
            if edits is not None:
                values.update(edits)
            result = Settings(**values).model_dump()
            if edits is not None:
                db.execute("INSERT OR REPLACE INTO preferences VALUES(1,?)", (json.dumps(result),))
            return result

    def model_event(self, name, payload):
        with closing(self.connection()) as db, db:
            if name == "model_attempt":
                db.execute("UPDATE analytics SET api_requests=api_requests+1 WHERE id=1")
            elif name == "model_fallback":
                db.execute("UPDATE analytics SET fallback_count=fallback_count+1 WHERE id=1")
            elif name == "model_usage":
                db.execute("""UPDATE analytics SET input_tokens=input_tokens+?,
                        output_tokens=output_tokens+?, generation_latency_ms=? WHERE id=1""",
                           (payload.get("input_tokens") or 0, payload.get("output_tokens") or 0,
                            payload.get("latency_ms") or 0))

    def active_model(self, model):
        with closing(self.connection()) as db, db:
            db.execute("UPDATE analytics SET active_model=? WHERE id=1", (model,))

    def retrieval_time(self, milliseconds):
        with closing(self.connection()) as db, db:
            db.execute("UPDATE analytics SET retrieval_latency_ms=? WHERE id=1", (milliseconds,))

    def save_research(self, session_id, journey, sources):
        research = {"session_id": session_id, "journey": journey, "sources": sources}
        with closing(self.connection()) as db, db:
            db.execute("UPDATE analytics SET research=? WHERE id=1", (json.dumps(research),))

    def clear_research(self):
        with closing(self.connection()) as db, db:
            db.execute("UPDATE analytics SET research='{}' WHERE id=1")

    def metrics(self):
        with closing(self.connection()) as db:
            row = dict(db.execute("SELECT * FROM analytics WHERE id=1").fetchone())
        research = json.loads(row.pop("research"))
        row.pop("id")
        row.update(journey=research.get("journey", []), sources=research.get("sources", []))
        return row
