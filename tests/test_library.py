"""Synthetic documents. Production vectors are exercised separately from the toy encoder."""
import io
import os
import re
import threading
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pytest

from backend.library import Library, LibraryError


class ToyEncoder:
    dimensions = 4
    limit = 254

    def offsets(self, text):
        return [m.span() for m in re.finditer(r"\S+", text)]

    def encode(self, texts):
        return np.array([
            [1 + int("orchid" in s.lower()) * 8, int("math" in s.lower()) * 8,
             int("fern" in s.lower()) * 8, 0.1] for s in texts
        ], dtype=np.float32)


@pytest.fixture
def lib(tmp_path):
    return Library(tmp_path, encoder=ToyEncoder())


def test_upload_search_persist_delete(lib, tmp_path):
    assert lib.documents() == []
    events = []
    orchid = lib.add("../orchids.txt", b"Orchids grow in warm greenhouses.",
                     emit=lambda name, detail: events.append(name))
    fern = lib.add("ferns.txt", "Ferns like shade.".encode("utf-16"))
    assert orchid["filename"] == "orchids.txt"
    assert events[-1] == "indexing_completed"
    assert lib.preview(fern["id"])["text"] == "Ferns like shade."
    assert lib.stats() == {"documents": 2, "chunks": 2, "dimensions": 4}
    reopened = Library(tmp_path, encoder=ToyEncoder())
    hit, = reopened.search("orchid", top_k=2, threshold=.9)
    assert hit["document_id"] == orchid["id"] and hit["score"] > .99
    assert reopened.search("orchid", document_ids=[fern["id"]], threshold=.9) == []
    assert reopened.search("orchid", document_ids=[]) == []
    reopened.delete(orchid["id"])
    assert lib.search("orchid", threshold=.9) == []
    with pytest.raises(LibraryError) as err:
        lib.preview(orchid["id"])
    assert err.value.status_code == 404


def test_chunk_overlap_and_rebuild(lib):
    words = "one two three four five six seven eight nine ten eleven twelve".split()
    lib.add("notes.txt", " ".join(words).encode(), chunk_size=8, chunk_overlap=2)
    hits = lib.search("notes", top_k=8, threshold=-1)
    texts = sorted((x["text"].split() for x in hits), key=lambda x: words.index(x[0]))
    assert texts == [words[:8], words[6:]]
    lib.rebuild(chunk_size=16, chunk_overlap=0)
    assert lib.stats()["chunks"] == 1


@pytest.mark.parametrize("name,blob", [
    ("bad.txt", b"\x00\x00garbage"), ("empty.txt", b" \r\n "),
    ("fake.pdf", b"hello"), ("fake.docx", b"invalid"), ("code.exe", b"text"),
])
def test_rejected_documents_leave_no_index(lib, name, blob):
    with pytest.raises(LibraryError):
        lib.add(name, blob)
    assert not lib.documents()


def test_duplicate_race(lib):
    barrier = threading.Barrier(2)

    def plant(i):
        barrier.wait()
        try:
            return lib.add(f"{i}.txt", b"One fern.")["status"]
        except LibraryError as exc:
            return exc.status_code

    with ThreadPoolExecutor(2) as pool:
        assert set(pool.map(plant, range(2))) == {"indexed", 409}
    assert len(lib.documents()) == 1


def test_pdf_empty_pages_and_source_numbers(lib):
    import pymupdf
    with pymupdf.open() as pdf:
        pdf.new_page()
        with pytest.raises(LibraryError, match="scanned|extractable"):
            lib.add("scan.pdf", pdf.tobytes())
        pdf.new_page().insert_text((40, 40), "Orchids grow on trees.")
        doc = lib.add("orchid.pdf", pdf.tobytes())
    assert doc["page_count"] == 2 and doc["warnings"]
    assert lib.search("orchid")[0]["page"] == 2


def scanned_pdf(*, mixed=False, footer=False):
    """Produce an in-memory scan with no embedded text layer in the body."""
    import pymupdf
    with pymupdf.open() as source, pymupdf.open() as pdf:
        original = source.new_page(width=420, height=200)
        original.insert_text((30, 76), "Orchids bloom in winter.", fontsize=22)
        if mixed:
            pdf.new_page().insert_text((40, 40), "Ferns like shade.")
        scan = pdf.new_page(width=420, height=200)
        scan.insert_image(scan.rect, pixmap=original.get_pixmap(dpi=200))
        assert not scan.get_text()
        if footer:
            scan.insert_text((180, 180), "Page 2")
        return pdf.tobytes(deflate=True)


@pytest.mark.parametrize("mixed,footer", [(False, False), (True, False), (True, True)])
def test_ocr_search_and_page_citation(lib, mixed, footer):
    events = []
    doc = lib.add("scan.pdf", scanned_pdf(mixed=mixed, footer=footer),
                  emit=lambda name, data: events.append((name, data)))
    number = 2 if mixed else 1
    assert doc["page_count"] == number and not doc["warnings"]
    assert [data for name, data in events if name == "ocr_started"] == [
        {"page": number, "page_count": number}]
    hit = lib.search("orchid", threshold=.9)[0]
    assert hit["page"] == number and "orchids bloom in winter" in hit["text"].lower()
    if mixed:
        assert lib.search("fern", threshold=.9)[0]["page"] == 1


def test_ocr_rebuild_recovers_skipped_pages(lib, monkeypatch):
    from backend import extraction
    with monkeypatch.context() as patch:
        patch.setattr(extraction, "_ocr_page", lambda page: "")
        doc = lib.add("old.pdf", scanned_pdf(mixed=True))
    assert doc["warnings"] and doc["chunk_count"] == 1
    lib.rebuild()
    updated = lib.preview(doc["id"])
    assert not updated["warnings"] and updated["chunk_count"] == 2
    assert "winter" in updated["text"].lower()


def test_missing_ocr_model_leaves_index_unchanged(lib, monkeypatch, tmp_path):
    monkeypatch.setattr("backend.extraction.TESSDATA", tmp_path)
    with pytest.raises(LibraryError, match="eng.traineddata"):
        lib.add("scan.pdf", scanned_pdf())
    assert not lib.documents()


def test_docx_sections_and_tables(lib):
    from docx import Document
    doc = Document()
    doc.add_heading("Orchid care", level=1)
    doc.add_paragraph("Orchids enjoy humidity.")
    doc.add_table(rows=1, cols=1).cell(0, 0).text = "Mist regularly."
    stream = io.BytesIO()
    doc.save(stream)
    row = lib.add("flower.docx", stream.getvalue())
    assert "Mist regularly." in lib.preview(row["id"])["text"]
    hit = lib.search("orchid")[0]
    assert hit["section"] == "Orchid care" and hit["page"] is None


def test_encoder_failure_rolls_back(lib):
    row = lib.add("notes.txt", b"An orchid blooms.")
    def broken(texts):
        raise RuntimeError("internal details")
    lib.encoder.encode = broken
    with pytest.raises(LibraryError, match="embed"):
        lib.rebuild()
    assert lib.preview(row["id"])["chunk_count"] == 1


@pytest.mark.skipif(os.getenv("BLOOM_TEST_LIVE_EMBEDDINGS") != "1",
                    reason="requires downloaded local MiniLM weights")
def test_real_semantic_search(tmp_path):
    lib = Library(tmp_path)
    lib.add("garden.txt", b"Botanists nurture seedlings with water and sunlight.")
    lib.add("travel.txt", b"A locomotive pulls passenger carriages along railway tracks.")
    hit = lib.search("How do trains transport people?", threshold=0.1)[0]
    assert hit["filename"] == "travel.txt"
    assert lib.stats()["dimensions"] == 384
