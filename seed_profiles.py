import argparse
from pymongo import MongoClient
from faker import Faker
import random
import os
from dotenv import load_dotenv
from passlib.hash import bcrypt

load_dotenv()
fake = Faker()
Faker.seed(42)

skills_pool = ["Python", "JavaScript", "React", "Node.js", "MongoDB", "AI", "ML", "Docker", "Kubernetes", "DevOps"]
languages = ["en"]

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/linkedin-mvp")
client = MongoClient(MONGO_URI)
db = client.get_default_database()
users_collection = db["users"]

def seed_profiles(n: int):
    data = []
    for _ in range(n):
        email = fake.unique.email()

        # Check if this email already exists, skip if it does
        if users_collection.find_one({"email": email}):
            continue

        data.append({
            "email": email,
            "password": bcrypt.hash("test1234"),
            "role": "user",
            "name": fake.name(),
            "headline": fake.job(),
            "skills": random.sample(skills_pool, k=random.randint(3, 5)),
            "experience": fake.paragraph(nb_sentences=3),
            "summary": fake.text(max_nb_chars=180),
            "photoUrl": "",
            "cvUrl": "",
            "language": random.choice(languages),
        })

    if data:
        users_collection.insert_many(data)
        print(f"✅ Seeded {len(data)} new user profiles.")
    else:
        print("ℹ️ No new profiles added (all generated emails already existed).")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed fake user profiles into MongoDB.")
    parser.add_argument("-n", "--number", type=int, default=50, help="Number of profiles to create")
    args = parser.parse_args()
    seed_profiles(args.number)