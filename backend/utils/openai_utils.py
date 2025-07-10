import openai
import os

openai.api_key = os.getenv("OPENAI_API_KEY")

def get_openai_matches(prompt: str, users: list):
    user_data = "\\n".join([
        f"Name: {u['name']}, Summary: {u['summary']}, Skills: {', '.join(u.get('skills', []))}"
        for u in users
    ])
    full_prompt = f"""\n Given the following user profiles:\n{user_data}\n\nWhich 3 best match the requirement: '{prompt}'?\nRespond only with their names.\n"""
    
    try:
        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=[{"role": "user", "content": full_prompt}]
        )
        return {"matches": response.choices[0].message.content.strip()}
    except Exception as e:
        return {"error": str(e)}
