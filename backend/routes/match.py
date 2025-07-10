from fastapi import APIRouter
from pydantic import BaseModel
from models import get_user_collection
from utils.openai_utils import get_openai_matches

router = APIRouter()

class PromptInput(BaseModel):
    prompt: str

@router.post("/")
def match_profiles(prompt_input: PromptInput):
    users = list(get_user_collection().find({}, {"_id": 0}))
    return get_openai_matches(prompt_input.prompt, users)
