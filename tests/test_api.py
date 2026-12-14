import json

import pytest
from fastapi.testclient import TestClient

from backend.main import create_app


def events(response):
    assert response.status_code == 200, response.text
    return [json.loads(line) for line in response.iter_lines() if line]


@pytest.fixture
def client(tmp_path):
    return TestClient(create_app(tmp_path), base_url="http://localhost")


def test_local_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_new_workspace_context_and_settings(client):
    assert client.get("/api/documents").json() == []
    session = client.post("/api/sessions").json()["id"]
    assert client.get(f"/api/sessions/{session}/messages").json() == []
    assert client.get(f"/api/sessions/{session}/context").json()["recent"] == []
    assert client.get("/api/settings").json()["window_size"] == 3
    assert client.patch("/api/settings", json={"window_size": 2}).json()["window_size"] == 2
    assert client.patch("/api/settings", json={"chunk_overlap": 200}).status_code == 422
    assert client.get("/api/settings").json()["chunk_overlap"] < 200
    assert client.get("/api/metrics").json()["api_requests"] == 0
    assert client.delete(f"/api/sessions/{session}").is_success
    assert client.get(f"/api/sessions/{session}/messages").status_code == 404


def test_empty_library_never_calls_groq(client):
    session = client.post("/api/sessions").json()["id"]
    rows = events(client.post("/api/chat", json={
        "session_id": session, "mode": "document", "question": "What is in the library?",
    }))
    result = next(row for row in rows if row["event"] == "generation_completed")
    assert result["sources"] == []
    assert "evidence" in result["answer"].lower()
    assert client.get("/api/metrics").json()["api_requests"] == 0
    assert client.get(f"/api/sessions/{session}/messages").json()[-1]["content"] == result["answer"]


def test_batch_upload_records_each_failure(client):
    response = client.post("/api/documents", files=[
        ("files", ("empty.txt", b"", "text/plain")),
        ("files", ("bad.exe", b"bad", "application/octet-stream")),
    ])
    failures = [row for row in events(response) if row["event"] == "operation_failed"]
    assert len(failures) == 2
    assert all(row["message"] for row in failures)
    assert client.get("/api/documents").json() == []


def test_local_origin_and_host(client):
    assert client.post("/api/sessions", headers={"Origin": "https://example.com"}).status_code == 403
    assert client.get("/api/facts", headers={"Host": "example.com"}).status_code == 400
    assert client.get("/.env").status_code == 404
