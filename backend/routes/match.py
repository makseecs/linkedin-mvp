from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List
from models import get_user_collection
from dependencies import get_current_user, TokenData
from utils.openai_utils import get_ai_response

router = APIRouter()

class ChatMessage(BaseModel):
    sender: str
    text: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage]


@router.post("/ai-chat")
def ai_chat(chat: ChatRequest, current_user: TokenData = Depends(get_current_user)):
    print("AI chat messages received:", chat.messages)
    print("Current user:", current_user.email)
    profiles = list(
        get_user_collection().find(
            {"email": {"$ne": current_user.email}},
            {"_id": 0, "password": 0},
        )
    )
    return get_ai_response(chat.messages, profiles)