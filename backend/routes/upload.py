from fastapi import APIRouter, UploadFile, File, Depends
import shutil
from pathlib import Path
from dependencies import get_current_user, TokenData # Import dependency

router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True) # Ensure upload directory exists

@router.post("/photo")
async def upload_photo(file: UploadFile = File(...), current_user: TokenData = Depends(get_current_user)):
    # Consider prefixing filename with user_id or email to prevent overwrites if names clash
    # For now, keeping it simple. User context is available via current_user.email if needed.
    file_path = UPLOAD_DIR / f"photo_{current_user.email}_{file.filename}" 
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    # This URL is relative to how static files are served.
    # If backend serves /uploads, then this is fine.
    # Otherwise, a full URL or a different strategy might be needed.
    return {"url": f"uploads/photo_{current_user.email}_{file.filename}"} 

@router.post("/cv")
async def upload_cv(file: UploadFile = File(...), current_user: TokenData = Depends(get_current_user)):
    file_path = UPLOAD_DIR / f"cv_{current_user.email}_{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return {"url": f"uploads/cv_{current_user.email}_{file.filename}"}
