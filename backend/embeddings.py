"""Local MiniLM embeddings and subdivisions that retain the original source wording."""
import os
from pathlib import Path
import re

from .extraction import LibraryError, Part


MODEL = "sentence-transformers/all-MiniLM-L6-v2"
REVISION = "c9745ed1d9f207416be6d2e6f8de32d1f16199bf"
MAX_CHUNKS = 8000


class MiniLM:
    dimensions = 384
    limit = 254  # MiniLM's 256 input positions minus CLS and SEP.

    def __init__(self):
        self.model = None

    def load(self):
        if self.model is None:
            try:
                from sentence_transformers import SentenceTransformer
                path = os.getenv("BLOOM_EMBEDDING_PATH")
                if path and not Path(path).is_dir():
                    raise LibraryError("BLOOM_EMBEDDING_PATH must point to a local MiniLM model directory.", 503)
                options = dict(device="cpu", revision=None if path else REVISION,
                               trust_remote_code=False, model_kwargs={"use_safetensors": True})
                try:
                    self.model = SentenceTransformer(path or MODEL, local_files_only=True, **options)
                except (OSError, ValueError):
                    if path:
                        raise
                    self.model = SentenceTransformer(MODEL, **options)
                dimension = getattr(self.model, "get_embedding_dimension", None)
                if (dimension or self.model.get_sentence_embedding_dimension)() != self.dimensions:
                    self.model = None
                    raise LibraryError("This index requires the 384-dimensional all-MiniLM-L6-v2 model.", 503)
            except LibraryError:
                raise
            except Exception:
                raise LibraryError("MiniLM is unavailable. Install the embedding dependencies and download the model, or set BLOOM_EMBEDDING_PATH to a complete local copy.", 503) from None
        return self.model

    def offsets(self, text):
        tokens = self.load().tokenizer(
            text, add_special_tokens=False, return_offsets_mapping=True,
            truncation=False, verbose=False,
        )
        return tokens["offset_mapping"]

    def encode(self, texts):
        return self.load().encode(
            texts, batch_size=32, convert_to_numpy=True,
            normalize_embeddings=True, show_progress_bar=False,
        )


def validate_chunking(size, overlap, limit):
    if not isinstance(size, int) or not 8 <= size <= limit:
        raise LibraryError(f"Chunk size must be between 8 and {limit} embedding tokens.")
    if not isinstance(overlap, int) or not 0 <= overlap < size:
        raise LibraryError("Chunk overlap must be smaller than the chunk size.")


def split_parts(parts, encoder, size, overlap):
    validate_chunking(size, overlap, encoder.limit)
    chunks = []
    for part in parts:
        offsets = encoder.offsets(part.text)
        start = 0
        while start < len(offsets):
            stop = min(start + size, len(offsets))
            if stop < len(offsets):
                # Near the end of a window, prefer a sentence ending.
                floor = start + max(overlap + 1, size * 3 // 4)
                for i in range(stop, floor, -1):
                    if re.search(r"[.!?。！？]$", part.text[offsets[i-1][0]:offsets[i-1][1]]):
                        stop = i
                        break
            text = part.text[offsets[start][0]:offsets[stop-1][1]]
            # Cutting inside a wordpiece may change tokenization of the new prefix.
            while len(encoder.offsets(text)) > size and stop > start + 1:
                stop -= 1
                text = part.text[offsets[start][0]:offsets[stop-1][1]]
            chunks.append(Part(text, part.page, part.section))
            if len(chunks) > MAX_CHUNKS:
                raise LibraryError("This upload creates over 8,000 chunks. Increase the chunk size or reduce overlap.", 413)
            if stop == len(offsets):
                break
            start = max(start + 1, stop - overlap)
    if not chunks:
        raise LibraryError("The document contains no indexable tokens.")
    return chunks
