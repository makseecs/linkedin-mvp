from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from models import get_user_collection

router = APIRouter()
users = get_user_collection()

class User(BaseModel):
    name: str
    headline: str
    skills: List[str]
    experience: str
    summary: str
    photoUrl: str = ""
    cvUrl: str = ""
    language: str = "en"

@router.get("/")
def get_all_users():
    return list(users.find({}, {"_id": 0}))

@router.post("/")
def create_user(user: User):
    users.insert_one(user.dict())
    return {"message": "User created"}

@router.put("/{name}")
def update_user(name: str, user: User):
    result = users.update_one({"name": name}, {"$set": user.dict()})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User updated"}

@router.get("/{name}")
def get_user_by_name(name: str):
    user = users.find_one({"name": name}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
