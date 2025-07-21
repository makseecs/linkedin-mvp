import os
import openai
import requests

openai.api_key = os.getenv("OPENAI_API_KEY")
MODEL_PROVIDER = os.getenv("MODEL_PROVIDER", "llama").lower()  # openai or llama


def build_system_prompt(users: list) -> str:
    """Create a system prompt describing available user profiles."""
    lines = []
    for u in users:
        skills = ", ".join(u.get("skills", []))
        location = u.get("location", "Unknown")
        headline = u.get("headline", "")
        lines.append(
            f"Name: {u['name']}; Profession: {headline}; Skills: {skills}; Location: {location}; Summary: {u.get('summary', '')}"
        )
    joined = "\n".join(lines)
    return (
        "You are a helpful assistant that matches service requests with professional profiles. "
        "Ask clarifying questions if the request lacks sufficient detail. Once the requirements are clear, list the matching professionals by name."\
        "\nAvailable profiles:\n" + joined
    )


def _normalize_messages(messages: list) -> list[dict]:
    """Convert ChatMessage models or dicts to plain dictionaries."""
    normalized = []
    for m in messages:
        if isinstance(m, dict):
            sender = m.get("sender")
            text = m.get("text")
        else:
            sender = getattr(m, "sender", None)
            text = getattr(m, "text", None)
        if sender is not None and text is not None:
            normalized.append({"sender": sender, "text": text})
    return normalized


def get_ai_response(messages: list, users: list):
    """Return a response from the configured AI provider."""
    normalized = _normalize_messages(messages)    
    system_prompt = build_system_prompt(users)
    if MODEL_PROVIDER == "llama":
        return _get_llama_response(system_prompt, normalized)
    else:
        return _get_openai_response(system_prompt, normalized)

def _get_openai_response(system_prompt: str, messages: list[dict]):
    try:
        chat_messages = [{"role": "system", "content": system_prompt}]
        for m in messages:
            role = "assistant" if m["sender"] == "bot" else "user"
            chat_messages.append({"role": role, "content": m["text"]})
        response = openai.ChatCompletion.create(model="gpt-4", messages=chat_messages)
        return {"response": response.choices[0].message.content.strip()}
    except Exception as e:
        return {"error": str(e)}


def _get_llama_response(system_prompt: str, messages: list[dict]):
    try:
        llama_endpoint = os.getenv("LLAMA_API_URL")
        llama_model = os.getenv("LLAMA_MODEL", "llama3.1:latest")
        conversation_lines = []
        for m in messages:
            prefix = "Assistant" if m["sender"] == "bot" else "User"
            conversation_lines.append(f"{prefix}: {m['text']}")
        prompt = system_prompt + "\n" + "\n".join(conversation_lines) + "\nAssistant:"
        payload = {"model": llama_model, "prompt": prompt, "stream": False}
        res = requests.post(llama_endpoint, json=payload)
        res.raise_for_status()
        return {"response": res.json().get("response", "").strip()}
    except Exception as e:
        return {"error": f"LLaMA error: {str(e)}"}
