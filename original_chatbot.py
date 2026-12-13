"""The original three-turn educational baseline. Run with python original_chatbot.py."""
from backend.intelligence import ModelError, ModelService

WINDOW_SIZE = 3
SYSTEM_PROMPT = {"role": "system", "content": (
    "You are a helpful assistant. Give concise and clear answers. "
    "If you do not remember something, do not guess."
)}


def build_context(question, history):
    return [SYSTEM_PROMPT, *history[-2 * WINDOW_SIZE:], {"role": "user", "content": question}]


def main():
    client = ModelService()
    history = []
    print("BLOOM | Terminal garden\nCommands: /history, /clear, /exit")
    while True:
        try:
            question = input("You > ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        command = question.lower().removeprefix("/")
        if command in {"exit", "quit"}:
            break
        if command == "clear":
            history.clear()
            print("Conversation cleared.")
        elif command == "history":
            for message in history:
                print(f"{message['role']} > {message['content']}")
            if not history:
                print("This conversation is empty.")
        elif question:
            try:
                result = client.generate(build_context(question, history))
            except ModelError as error:
                print(error)
                continue
            print(f"Sprout ({result['model']}) > {result['text']}")
            history.extend([{"role": "user", "content": question},
                            {"role": "assistant", "content": result["text"]}])


if __name__ == "__main__":
    main()
