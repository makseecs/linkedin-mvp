from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from passlib.hash import bcrypt
from jose import jwt
from models import get_user_collection
import os

auth_router = APIRouter()
JWT_SECRET = os.getenv("JWT_SECRET", "secret")
ALGORITHM = "HS256"

class UserCreate(BaseModel):
    email: str
    password: str

@auth_router.post("/register")
def register(user: UserCreate):
    users = get_user_collection()
    if users.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = bcrypt.hash(user.password)
    users.insert_one({"email": user.email, "password": hashed, "role": "user"})
    return {"message": "Registered successfully"}

@auth_router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    users = get_user_collection()
    user = users.find_one({"email": form_data.username})
    if not user or not bcrypt.verify(form_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = jwt.encode({"sub": user["email"], "role": user.get("role", "user")}, JWT_SECRET, algorithm=ALGORITHM)
    return {"access_token": token, "token_type": "bearer"}
