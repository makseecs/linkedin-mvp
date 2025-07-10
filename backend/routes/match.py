from fastapi import APIRouter, Depends
from pydantic import BaseModel
from models import get_user_collection
from utils.openai_utils import get_openai_matches
from dependencies import get_current_user, TokenData # Import dependency

router = APIRouter()

class PromptInput(BaseModel):
    prompt: str

@router.post("/")
def match_profiles(prompt_input: PromptInput, current_user: TokenData = Depends(get_current_user)):
    # Exclude the current user's profile from the matching pool
    users = list(get_user_collection().find({"email": {"$ne": current_user.email}}, {"_id": 0, "password": 0}))
    # Also consider if some profiles should be excluded based on privacy settings in future
    return get_openai_matches(prompt_input.prompt, users)
