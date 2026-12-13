from types import SimpleNamespace as Row
import pytest

from backend.intelligence import ModelError, ModelService, PREFERENCES
from original_chatbot import build_context


class Problem(Exception):
    def __init__(self, status):
        super().__init__("private upstream detail")
        self.status_code = status


def completion(text="Basil is a herb."):
    return Row(choices=[Row(message=Row(content=text))],
               usage=Row(prompt_tokens=18, completion_tokens=6))


class FakeGroq:
    def __init__(self, results):
        self.results = iter(results)
        self.calls = []
        self.models = Row(list=lambda: Row(data=[Row(id=name) for name in (
            "whisper-large-v3", *PREFERENCES)]))
        self.chat = Row(completions=Row(create=self.create))

    def create(self, **kwargs):
        self.calls.append(kwargs)
        result = next(self.results)
        if isinstance(result, Exception):
            raise result
        return result


def test_missing_key():
    with pytest.raises(ModelError, match="GROQ_API_KEY"):
        ModelService(api_key="").models()


def test_authentication_stops_and_hides_upstream_error():
    fake = FakeGroq([Problem(401)])
    service = ModelService(client=fake)
    for _ in range(2):
        with pytest.raises(ModelError) as error:
            service.generate([{"role":"user","content":"hello"}])
        assert error.value.status_code == 401
        assert "private" not in str(error.value)
    assert len(fake.calls) == 1


def test_dynamic_discovery_fallback_empty_usage_and_last_success():
    fake = FakeGroq([Problem(429), completion(""), completion(), completion()])
    service = ModelService(client=fake)
    assert service.models() == list(PREFERENCES)
    events = []
    messages = [{"role":"user","content":"What is basil?"}]
    result = service.generate(messages, emit=lambda name, data: events.append((name,data)))
    assert result["text"] == "Basil is a herb."
    assert result["fallbacks"] == 2 and result["attempts"] == 3
    assert result["input_tokens"] == 18 and result["output_tokens"] == 6
    assert [name for name, data in events].count("model_attempt") == 3
    assert [name for name, data in events].count("model_usage") == 2
    assert service.generate(messages)["model"] == result["model"]
    assert "reasoning_effort" in fake.calls[-1]


def test_baseline_keeps_three_complete_turns():
    history = [{"role": role, "content": str(i)} for i in range(5)
               for role in ("user", "assistant")]
    context = build_context("next", history)
    assert context[1:-1] == history[-6:]
    assert len(history) == 10 and context[0]["role"] == "system"
