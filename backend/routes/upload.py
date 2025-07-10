from fastapi import APIRouter, UploadFile, File
import shutil
from pathlib import Path

router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

@router.post("/photo")
async def upload_photo(file: UploadFile = File(...)):
    file_path = UPLOAD_DIR / f"photo_{file.filename}"
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return {"url": f"/uploads/{file_path.name}"}

@router.post("/cv")
async def upload_cv(file: UploadFile = File(...)):
    file_path = UPLOAD_DIR / f"cv_{file.filename}"
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return {"url": f"/uploads/{file_path.name}"}
