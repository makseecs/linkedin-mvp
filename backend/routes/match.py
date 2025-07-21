from fastapi import APIRouter, Depends
from pydantic import BaseModel
from models import get_user_collection
from dependencies import get_current_user, TokenData
from utils.openai_utils import get_ai_response

router = APIRouter()

class ChatPrompt(BaseModel):
    prompt: str

@router.post("/ai-chat")
def ai_chat(prompt_input: ChatPrompt, current_user: TokenData = Depends(get_current_user)):
    print("AI prompt received:", prompt_input.prompt)
    print("Current user:", current_user.email)
    profiles = list(get_user_collection().find({"email": {"$ne": current_user.email}}, {"_id": 0, "password": 0}))
    return get_ai_response(prompt_input.prompt, profiles)
