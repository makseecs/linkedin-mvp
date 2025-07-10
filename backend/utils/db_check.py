from pymongo import MongoClient
import os

def test_connection():
    uri = os.getenv("MONGO_URI", "")
    try:
        client = MongoClient(uri, serverSelectionTimeoutMS=3000)
        client.server_info()  # Trigger connection test
        print("✅ MongoDB connected successfully.")
        return True
    except Exception as e:
        print("❌ MongoDB connection failed:", str(e))
        return False

if __name__ == "__main__":
    test_connection()
