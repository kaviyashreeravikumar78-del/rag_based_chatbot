"""Server-only Groq discovery and bounded chat-completion fallback."""
import os
import re
from pathlib import Path
from threading import RLock
from time import monotonic

from dotenv import load_dotenv


PREFERENCES = (
    "qwen/qwen3.8-27b", "allam-2-7b",
    "openai/gpt-oss-120b", "openai/gpt-oss-20b",
)
ROOT = Path(__file__).resolve().parents[1]


class ModelError(RuntimeError):
    def __init__(self, message, status_code=503):
        super().__init__(message)
        self.status_code = status_code


def _safe_error(error):
    # Upstream error bodies may echo prompts or authentication details.
    status = getattr(error, "status_code", None)
    if status == 401:
        return ModelError("Groq rejected the API key. Update GROQ_API_KEY and restart BLOOM.", 401)
    if status == 403:
        return ModelError("Groq denied access. Check your project and model permissions.", 403)
    if status == 429:
        return ModelError("Groq reached its rate limit. Try again after the limit resets.", 429)
    if status in (400, 404, 413, 422):
        return ModelError("The model could not accept this request. Check the model and token budgets.", 422)
    if status == 408 or "timeout" in type(error).__name__.lower():
        return ModelError("Groq timed out. Please try again.", 504)
    return ModelError("Groq is unavailable. Check your connection and try again.")


def _text_model(model):
    name = model.id.lower()
    excluded = ("whisper", "guard", "safeguard", "tts", "orpheus", "compound",
                "embed", "moderation", "prompt-guard", "playai", "speech")
    return getattr(model, "active", True) is not False and not any(word in name for word in excluded)


class ModelService:
    def __init__(self, client=None, api_key=None):
        load_dotenv(ROOT / ".env", override=False)
        self._key = os.getenv("GROQ_API_KEY") if api_key is None else api_key
        self._client = client
        self._catalog = {}
        self._expires = 0
        self._auth_error = None
        self._lock = RLock()
        self.last_model = None

    def _connection(self):
        if self._auth_error:
            raise self._auth_error
        if self._client is None:
            if not self._key or not self._key.strip():
                raise ModelError("GROQ_API_KEY is missing from the root .env file.")
            try:
                from groq import Groq
            except ImportError:
                raise ModelError("Install the backend dependencies to connect to Groq.") from None
            self._client = Groq(api_key=self._key, timeout=25.0, max_retries=0)
        return self._client

    def _failure(self, error):
        safe = _safe_error(error)
        if safe.status_code == 401:
            self._auth_error = safe
        return safe

    def models(self):
        with self._lock:
            client = self._connection()
            if monotonic() >= self._expires:
                try:
                    models = client.models.list().data
                except Exception as error:
                    raise self._failure(error) from None
                self._catalog = {model.id: model for model in models if _text_model(model)}
                self._expires = monotonic() + 300
            return list(dict.fromkeys(m for m in (*PREFERENCES, *sorted(self._catalog))
                                      if m in self._catalog))

    def generate(self, messages, preferred=None, temperature=0.5, output_tokens=512, emit=None):
        emit = emit or (lambda name, data: None)
        available = self.models()
        ordered = list(dict.fromkeys(m for m in (preferred, self.last_model, *available)
                                     if m in available))
        if not ordered:
            raise ModelError("Groq did not list any active text generation models for this key.")
        started = monotonic()
        failure = None
        candidates = ordered[:4]
        for index, model in enumerate(candidates):
            if index:
                emit("model_fallback", {"model": model, "previous_model": candidates[index - 1],
                                        "reason": str(failure)})
            emit("model_attempt", {"model": model, "attempt": index + 1})
            metadata = self._catalog[model]
            limit = getattr(metadata, "max_completion_tokens", None) or output_tokens
            params = dict(model=model, messages=messages, temperature=temperature,
                          max_completion_tokens=min(int(limit), output_tokens))
            if model.startswith("openai/gpt-oss-"):
                params["reasoning_effort"] = "low"
            if model == "qwen/qwen3-32b":
                params["reasoning_format"] = "hidden"
            attempted = monotonic()
            try:
                response = self._connection().chat.completions.create(**params)
            except Exception as error:
                if isinstance(error, ModelError):
                    raise
                failure = self._failure(error)
                if failure.status_code == 401:
                    raise failure from None
                continue
            usage = getattr(response, "usage", None)
            metrics = {"model": model, "input_tokens": getattr(usage, "prompt_tokens", None),
                       "output_tokens": getattr(usage, "completion_tokens", None),
                       "latency_ms": round((monotonic() - attempted) * 1000)}
            emit("model_usage", metrics.copy())
            content = response.choices[0].message.content if response.choices else None
            answer = re.sub(r"(?is)<think>.*?(?:</think>|$)", "", content or "").strip()
            if not answer:
                failure = ModelError("Groq returned an empty answer. Try increasing the output budget.", 502)
                continue
            self.last_model = model
            return {**metrics, "text": answer, "attempts": index + 1, "fallbacks": index,
                    "latency_ms": round((monotonic() - started) * 1000)}
        raise failure
