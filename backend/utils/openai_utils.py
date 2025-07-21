import os
import openai
import requests

openai.api_key = os.getenv("OPENAI_API_KEY")
MODEL_PROVIDER = os.getenv("MODEL_PROVIDER", "llama").lower()  # openai or llama

def get_ai_response(prompt: str, users: list):
    user_data = "\n".join([
        f"Name: {u['name']}, Summary: {u['summary']}, Skills: {', '.join(u.get('skills', []))}"
        for u in users
    ])
    full_prompt = f"Given the following profiles:\n{user_data}\n\nQuery: '{prompt}'\nRespond conversationally:"

    if MODEL_PROVIDER == "llama":
        return get_llama_response(full_prompt)
    else:
        return get_openai_response(full_prompt)

def get_openai_response(prompt: str):
    try:
        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=[{"role": "user", "content": prompt}]
        )
        return {"response": response.choices[0].message.content.strip()}
    except Exception as e:
        return {"error": str(e)}


def get_llama_response(prompt: str):
    try:
        llama_endpoint = os.getenv("LLAMA_API_URL")
        llama_model = os.getenv("LLAMA_MODEL", "llama3.1:latest")
        payload = {
            "model": llama_model,
            "prompt": prompt,
            "stream": False
        }
        res = requests.post(llama_endpoint, json=payload)
        res.raise_for_status()
        return {"response": res.json().get("response", "").strip()}
    except Exception as e:
        return {"error": f"LLaMA error: {str(e)}"}
