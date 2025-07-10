# LinkedIn MVP Backend Setup
# This is the **FastAPI backend** for the AI-powered LinkedIn-style portal.
python -m venv venv
source venv/bin/activate 
pip install -r requirements.txt
uvicorn main:app --reload --port 8000


#####!Docker Setup
# To run the backend in Docker, use the following command:
docker build -t linked-backend .
docker run -p 8000:8000 --env-file .env linked-backend