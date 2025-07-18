from fastapi import APIRouter, HTTPException, Body, Depends, Form, UploadFile, File
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from models import get_user_collection
from dependencies import get_current_user, get_current_admin_user, TokenData
from pathlib import Path
import shutil
import pymongo

router = APIRouter()
users_collection = get_user_collection()

# Ensure indexes
users_collection.create_index([("email", pymongo.ASCENDING)], unique=True)
users_collection.create_index([("name", pymongo.TEXT)])


# ----------------------------
# MODELS
# ----------------------------
class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    headline: Optional[str] = None
    skills: Optional[List[str]] = None
    experience: Optional[str] = None
    summary: Optional[str] = None
    photoUrl: Optional[str] = None
    cvUrl: Optional[str] = None
    language: Optional[str] = None
    role: Optional[str] = None
    dob: Optional[str] = None
    gender: Optional[str] = None

class UserProfileCreate(BaseModel):
    name: str
    email: EmailStr
    headline: str
    skills: List[str]
    experience: str
    summary: str
    photoUrl: str = ""
    cvUrl: str = ""
    language: str = "en"
    role: str = "user"
    dob: Optional[str] = None
    gender: Optional[str] = None

class UserProfileResponse(UserProfileCreate):
    name: Optional[str] = None
    headline: Optional[str] = None
    skills: Optional[List[str]] = None
    experience: Optional[str] = None
    summary: Optional[str] = None


# ----------------------------
# ROUTES
# ----------------------------

@router.get("/", response_model=List[UserProfileResponse])
def get_all_users():
    return list(users_collection.find({}, {"_id": 0, "password": 0}))


@router.post("/", response_model=UserProfileResponse, status_code=201)
def create_user_profile(user_profile: UserProfileCreate, current_user: TokenData = Depends(get_current_user)):
    if user_profile.email != current_user.email:
        raise HTTPException(status_code=403, detail="Cannot create a profile for another user.")

    if users_collection.find_one({"email": user_profile.email}):
        raise HTTPException(status_code=409, detail=f"Profile for email {user_profile.email} already exists.")

    user_data_to_insert = user_profile.dict()
    auth_user = users_collection.find_one({"email": user_profile.email})

    if auth_user:
        update_data = {k: v for k, v in user_profile.dict().items() if v is not None}
        if 'role' not in update_data and 'role' in auth_user:
            update_data['role'] = auth_user['role']
        users_collection.update_one({"email": user_profile.email}, {"$set": update_data})
    else:
        Path("uploads").mkdir(exist_ok=True)
        users_collection.insert_one(user_data_to_insert)

    created_profile = users_collection.find_one({"email": user_profile.email}, {"_id": 0, "password": 0})
    if created_profile:
        return created_profile
    raise HTTPException(status_code=500, detail="Error retrieving profile after creation.")


@router.put("/{user_email_in_path}", response_model=UserProfileResponse)
def update_user_profile_by_email(
    user_email_in_path: EmailStr,
    profile_update: UserProfileUpdate,
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.email != user_email_in_path and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to update this profile.")

    if current_user.email == user_email_in_path and profile_update.role and profile_update.role != current_user.role:
        raise HTTPException(status_code=403, detail="Users cannot change their own role.")

    update_data = {k: v for k, v in profile_update.dict(exclude_unset=True).items()}

    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided.")

    result = users_collection.update_one(
        {"email": user_email_in_path},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Profile not found.")

    updated_profile = users_collection.find_one({"email": user_email_in_path}, {"_id": 0, "password": 0})
    return updated_profile


@router.put("/me/form", response_model=UserProfileResponse)
async def update_my_profile_via_form(
    name: str = Form(...),
    headline: str = Form(...),
    skills: str = Form(...),
    experience: str = Form(...),
    summary: str = Form(...),
    language: str = Form(...),
    dob: Optional[str] = Form(None),
    gender: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    cv: Optional[UploadFile] = File(None),
    current_user: TokenData = Depends(get_current_user)
):
    Path("uploads").mkdir(exist_ok=True)

    update_data = {
        "name": name,
        "headline": headline,
        "skills": [s.strip() for s in skills.split(",") if s.strip()],
        "experience": experience,
        "summary": summary,
        "language": language,
        "dob": dob,
        "gender": gender,
    }

    if photo:
        photo_path = Path("uploads") / f"photo_{current_user.email}_{photo.filename}"
        with open(photo_path, "wb") as buffer:
            shutil.copyfileobj(photo.file, buffer)
        update_data["photoUrl"] = f"/uploads/{photo_path.name}"

    if cv:
        cv_path = Path("uploads") / f"cv_{current_user.email}_{cv.filename}"
        with open(cv_path, "wb") as buffer:
            shutil.copyfileobj(cv.file, buffer)
        update_data["cvUrl"] = f"/uploads/{cv_path.name}"

    result = users_collection.update_one(
        {"email": current_user.email},
        {"$set": update_data}
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Profile not found.")

    updated_profile = users_collection.find_one({"email": current_user.email}, {"_id": 0, "password": 0})
    return updated_profile


@router.get("/{email}", response_model=UserProfileResponse)
def get_user_profile_by_email(email: EmailStr):
    user = users_collection.find_one({"email": email}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User profile not found.")
    return user


@router.delete("/{email}", status_code=200)
def delete_user_profile_by_email(email: EmailStr, current_user: TokenData = Depends(get_current_admin_user)):
    if email == current_user.email:
        raise HTTPException(status_code=403, detail="Admins cannot delete their own profile.")

    result = users_collection.delete_one({"email": email})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User profile not found.")
    return {"message": f"User profile for {email} deleted successfully."}
