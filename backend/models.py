from pymongo import MongoClient
import os
from dotenv import load_dotenv

load_dotenv()  # Ensure it's loaded here too if models.py is used directly

MONGO_URI = os.getenv("MONGO_URI")

client = MongoClient(MONGO_URI)
db = client.get_default_database()  # This uses DB from the URI path

def get_user_collection():
    return db["users"]
