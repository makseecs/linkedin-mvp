from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import users, match, upload
from auth import auth_router
from dotenv import load_dotenv
load_dotenv()  
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router, prefix="/users", tags=["Users"])
app.include_router(match.router, prefix="/match", tags=["AI Matching"])
app.include_router(upload.router, prefix="/upload", tags=["Uploads"])
app.include_router(auth_router, prefix="/auth", tags=["Auth"])

@app.get("/")
def root():
    return {"message": "LinkedIn MVP Backend is running"}
