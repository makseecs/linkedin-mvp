from fastapi import APIRouter, HTTPException, Body, Depends
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from models import get_user_collection
from dependencies import get_current_user, get_current_admin_user, TokenData # Import dependencies
from bson import ObjectId 
import pymongo

router = APIRouter()
users_collection = get_user_collection()

# Ensure indexes for faster queries, especially on email
users_collection.create_index([("email", pymongo.ASCENDING)], unique=True)
users_collection.create_index([("name", pymongo.TEXT)])


class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    headline: Optional[str] = None
    skills: Optional[List[str]] = None
    experience: Optional[str] = None
    summary: Optional[str] = None
    photoUrl: Optional[str] = None
    cvUrl: Optional[str] = None
    language: Optional[str] = None
    role: Optional[str] = None # Added for admin toggle

class UserProfileCreate(BaseModel):
    name: str
    email: EmailStr # Ensure email is part of profile creation and is a valid email
    headline: str
    skills: List[str]
    experience: str
    summary: str
    photoUrl: str = ""
    cvUrl: str = ""
    language: str = "en"
    role: str = "user" # Default role

class UserProfileResponse(UserProfileCreate):
    # This model is used for responses.
    # Fields should be optional if they might not exist in the database yet,
    # especially for users who have registered but not filled out their full profile.
    name: Optional[str] = None
    headline: Optional[str] = None
    skills: Optional[List[str]] = None
    experience: Optional[str] = None
    summary: Optional[str] = None
    # email, photoUrl, cvUrl, language, role are inherited from UserProfileCreate
    # and their optionality/requirement should be consistent or explicitly overridden if needed.
    # UserProfileCreate has email: EmailStr (required), photoUrl: str = "" (defaulted, so effectively optional in response if not set)
    # cvUrl: str = "" (defaulted), language: str = "en" (defaulted), role: str = "user" (defaulted)
    # So these are fine. The main issue was with name, headline, skills, experience, summary.


@router.get("/", response_model=List[UserProfileResponse])
def get_all_users(current_user: TokenData = Depends(get_current_user)):
    # Exclude password field if it was ever stored in this collection (it shouldn't be)
    return list(users_collection.find({}, {"_id": 0, "password": 0}))

@router.post("/", response_model=UserProfileResponse, status_code=201)
def create_user_profile(user_profile: UserProfileCreate, current_user: TokenData = Depends(get_current_user)):
    # User can only create a profile for themselves, linking it to their authenticated email.
    if user_profile.email != current_user.email:
        raise HTTPException(status_code=403, detail="Cannot create a profile for another user.")

    # Check if user with this email already has a profile
    if users_collection.find_one({"email": user_profile.email}):
        raise HTTPException(status_code=409, detail=f"Profile for email {user_profile.email} already exists.")
    
    # The auth system creates the user with email/password/role.
    # This endpoint creates/updates their detailed profile.
    # It's possible the user object in DB from auth already has email and role.
    # We should ideally update that existing user document.
    
    # Let's try to update if user (from auth) exists, else insert (though auth should create first).
    # This logic assumes that the 'users' collection is the same one auth uses.
    # If auth uses a different collection, this needs rethinking.
    # For now, assuming it's the same collection and auth.py adds email & role.
    
    user_data_to_insert = user_profile.dict()
    
    # Try to find user by email (created during /auth/register) and update their profile details.
    auth_user = users_collection.find_one({"email": user_profile.email})
    if auth_user:
        # User exists from auth registration, update their profile fields
        # Merge new profile data, keeping existing auth fields like password (if any, though should be separate)
        # and ensuring the role from auth is not accidentally overwritten unless specified.
        update_data = {k: v for k, v in user_profile.dict().items() if v is not None}
        if 'role' not in update_data and 'role' in auth_user: # Keep original role if not explicitly changing
             update_data['role'] = auth_user['role']

        users_collection.update_one(
            {"email": user_profile.email},
            {"$set": update_data}
        )
        # Fetch the updated document to return it
        created_profile = users_collection.find_one({"email": user_profile.email}, {"_id": 0, "password": 0})
        if created_profile:
            return created_profile
        else: # Should not happen if update was successful
            raise HTTPException(status_code=500, detail="Error retrieving profile after creation.")

    else:
        # This case should ideally not happen if registration precedes profile creation.
        # If it does, it means creating a profile for a non-registered email, which might be an issue.
        # For now, let's proceed with insertion, but flag this as a potential architectural concern.
        print(f"Warning: Creating profile for email {user_profile.email} which was not found (expected from auth registration).")
        users_collection.insert_one(user_data_to_insert)
        # Fetch the inserted document to return it
        created_profile = users_collection.find_one({"email": user_profile.email}, {"_id": 0, "password": 0})
        if created_profile:
             return created_profile
        raise HTTPException(status_code=500, detail="Error retrieving profile after insertion.")


@router.put("/{user_email_in_path}", response_model=UserProfileResponse) # Renamed path param for clarity
def update_user_profile_by_email(
    user_email_in_path: EmailStr, 
    profile_update: UserProfileUpdate, 
    current_user: TokenData = Depends(get_current_user)
):
    # Check if the authenticated user is trying to update their own profile or if they are an admin
    if current_user.email != user_email_in_path and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to update this profile.")

    # Admins should not be able to change their own role to 'user' using this endpoint if they are the only admin.
    # This logic can be more complex depending on business rules.
    if current_user.email == user_email_in_path and profile_update.role and profile_update.role != current_user.role and current_user.role == "admin":
        # Optional: Add logic to prevent admin self-demotion if they are the sole admin.
        # For now, allowing admin to change their own role.
        pass

    # If an admin is changing another user's role, that's fine.
    # If a user is updating their own profile, they cannot change their role.
    if current_user.email == user_email_in_path and profile_update.role and profile_update.role != current_user.role:
        raise HTTPException(status_code=403, detail="Users cannot change their own role.")


    update_data = {k: v for k, v in profile_update.dict(exclude_unset=True).items()} # Use exclude_unset for partial updates

    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided.")

    result = users_collection.update_one(
        {"email": user_email_in_path},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail=f"User profile with email {user_email_in_path} not found.")
    
    updated_profile = users_collection.find_one({"email": user_email_in_path}, {"_id": 0, "password": 0})
    if not updated_profile:
         raise HTTPException(status_code=404, detail=f"User profile with email {user_email_in_path} not found after update attempt.")
    return updated_profile


@router.get("/{email}", response_model=UserProfileResponse)
def get_user_profile_by_email(email: EmailStr, current_user: TokenData = Depends(get_current_user)):
    # Any authenticated user can view any profile for now.
    # Add specific logic if only own profile or admin can view certain profiles/fields.
    user = users_collection.find_one({"email": email}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail=f"User profile with email {email} not found.")
    return user

@router.delete("/{email}", status_code=200)
def delete_user_profile_by_email(email: EmailStr, current_user: TokenData = Depends(get_current_admin_user)):
    # Only admins can delete profiles.
    # Admin cannot delete themselves.
    if email == current_user.email:
        raise HTTPException(status_code=403, detail="Admins cannot delete their own profile via this route.")

    result = users_collection.delete_one({"email": email})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail=f"User profile with email {email} not found.")
    return {"message": f"User profile for {email} deleted successfully."}
