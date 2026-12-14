"""Bounded document extraction. Pages and sections survive chunking as source metadata."""
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path, PurePosixPath
import re
import unicodedata
import zipfile


MAX_BYTES = 16 * 1024 * 1024
MAX_TEXT = 2_000_000
MAX_PAGES = 2000
TESSDATA = Path(__file__).resolve().parent / "tessdata"


class LibraryError(ValueError):
    def __init__(self, message, status_code=422):
        super().__init__(message)
        self.status_code = status_code


@dataclass(frozen=True)
class Part:
    text: str
    page: int | None = None
    section: str | None = None


def safe_name(filename, content):
    if not content:
        raise LibraryError("The uploaded file is empty.")
    if len(content) > MAX_BYTES:
        raise LibraryError("Each file can be up to 16 MiB.", 413)
    name = PurePosixPath((filename or "").replace("\\", "/")).name
    name = re.sub(r'[<>:"|?*]', "_", name)
    name = "".join(c for c in name if not unicodedata.category(c).startswith("C")).strip()
    if not name or len(name) > 200:
        raise LibraryError("Choose a filename with 1 to 200 characters.")
    kind = PurePosixPath(name).suffix.lower().lstrip(".")
    if kind not in {"pdf", "docx", "txt"}:
        raise LibraryError("Choose a PDF, TXT or DOCX file.", 415)
    return name, kind


def clean(text):
    text = unicodedata.normalize("NFC", text.replace("\r\n", "\n").replace("\r", "\n"))
    return re.sub(r"\n{3,}", "\n\n", re.sub(r"[^\S\n]+", " ", text)).strip()


def _needs_ocr(page, text):
    if not text:
        return bool(page.get_contents())
    # Some scans include a selectable page number or footer over the image.
    if len(text) > 100:
        return False
    bounds = page.cropbox
    return any((bounds & image["bbox"]).get_area() >= bounds.get_area() * .6
               for image in page.get_image_info())


def _ocr_page(page):
    # Bound both dimensions and total pixels before rendering large PDF pages.
    width, height = page.rect.width, page.rect.height
    if width <= 0 or height <= 0:
        return ""
    dpi = int(min(250, 72 * 4800 / max(width, height),
                  72 * (8_000_000 / (width * height)) ** .5))
    if dpi < 1:
        raise LibraryError("The PDF page is too large for OCR. Resize it and try again.", 413)
    if not (TESSDATA / "eng.traineddata").is_file():
        raise LibraryError("Restore backend/tessdata/eng.traineddata to enable English OCR.", 503)
    textpage = page.get_textpage_ocr(language="eng", full=True, dpi=dpi, tessdata=str(TESSDATA))
    return clean(page.get_text(textpage=textpage, sort=True))


def _pdf(blob, emit=None):
    import pymupdf
    if b"%PDF-" not in blob[:1024]:
        raise LibraryError("The file does not contain a PDF header.")
    parts, empty, failed, total = [], [], [], 0
    with pymupdf.open(stream=blob, filetype="pdf") as doc:
        if doc.needs_pass:
            raise LibraryError("This PDF is password protected. Upload an unlocked copy.")
        if len(doc) > MAX_PAGES:
            raise LibraryError("The PDF exceeds the 2,000-page limit.", 413)
        count = len(doc)
        for i, page in enumerate(doc, 1):
            text = clean(page.get_text(sort=True))
            if not text.strip("\ufffd \n\t"):
                text = ""
            if _needs_ocr(page, text):
                if emit:
                    emit("ocr_started", {"page": i, "page_count": count})
                try:
                    recognized = _ocr_page(page)
                except LibraryError:
                    raise
                except (RuntimeError, ValueError, OSError):
                    failed.append(i)
                    recognized = ""
                if not text:
                    text = recognized
                elif len(recognized) > len(text):
                    text = recognized if text in recognized else f"{text}\n{recognized}"
            if text:
                total += len(text)
                if total > MAX_TEXT:
                    raise LibraryError("Extracted text exceeds the two-million character limit.", 413)
                parts.append(Part(text, page=i))
            elif not failed or failed[-1] != i:
                empty.append(i)
    if not parts:
        if failed:
            raise LibraryError("Local OCR failed. Check the English OCR model and retry.", 503)
        raise LibraryError("This PDF has no extractable text. Try a clearer scan of printed English text.")
    warnings = []
    if failed:
        warnings.append("OCR failed on PDF pages " + ", ".join(map(str, failed[:20])) +
                        ". Only selectable text was kept on those pages.")
    if empty:
        pages = ", ".join(str(i) for i in empty[:20])
        suffix = " and more" if len(empty) > 20 else ""
        warnings.append(f"No text on PDF pages {pages}{suffix}. These pages were skipped.")
    return parts, count, warnings


def _docx(blob):
    from docx import Document
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    stream = BytesIO(blob)
    with zipfile.ZipFile(stream) as archive:
        contents = archive.infolist()
        if len(contents) > 4000 or sum(i.file_size for i in contents) > 64 * 1024 * 1024:
            raise LibraryError("This DOCX exceeds the expanded document size limit.", 413)
        if "word/document.xml" not in archive.namelist():
            raise LibraryError("The file does not contain a Word document.")
    stream.seek(0)
    doc = Document(stream)
    parts, paragraphs = [], []
    section = None
    for child in doc.element.body:
        if child.tag.endswith("}p"):
            p = Paragraph(child, doc)
            text = p.text
            if p.style is not None and p.style.name.startswith("Heading"):
                if paragraphs:
                    parts.append(Part(clean("\n".join(paragraphs)), section=section))
                paragraphs = []
                section = clean(text)[:200]
        elif child.tag.endswith("}tbl"):
            rows = Table(child, doc).rows
            text = "\n".join(" | ".join(c.text for c in row.cells) for row in rows)
        else:
            continue
        if text.strip():
            paragraphs.append(text)
    if paragraphs:
        parts.append(Part(clean("\n".join(paragraphs)), section=section))
    return parts, None, []


def _txt(blob):
    encodings = ["utf-8-sig", "cp1252"]
    if blob.startswith((b"\xff\xfe", b"\xfe\xff")):
        encodings = ["utf-16"]
    for encoding in encodings:
        try:
            text = blob.decode(encoding)
        except UnicodeDecodeError:
            continue
        if any(unicodedata.category(c) == "Cc" and c not in "\n\r\t\f" for c in text):
            raise LibraryError("The TXT file contains binary control characters.")
        return [Part(clean(text))], None, []
    raise LibraryError("Save the TXT file as UTF-8, UTF-16 with BOM or Windows-1252.")


def extract(kind, blob, emit=None):
    try:
        if kind == "pdf":
            parts, count, warnings = _pdf(blob, emit)
        else:
            parts, count, warnings = {"docx": _docx, "txt": _txt}[kind](blob)
    except LibraryError:
        raise
    except ImportError:
        raise LibraryError(f"Install the {kind.upper()} extraction dependencies.", 503) from None
    except Exception:
        raise LibraryError(f"The {kind.upper()} file could not be read. Check its format and contents.") from None
    if not any(p.text for p in parts):
        raise LibraryError("The document contains no readable text.")
    if sum(len(p.text) for p in parts) > MAX_TEXT:
        raise LibraryError("Extracted text exceeds the two-million character limit.", 413)
    return parts, count, warnings
