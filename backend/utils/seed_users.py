from pymongo import MongoClient
from faker import Faker
import random
import os
from dotenv import load_dotenv
load_dotenv()  

import random
import os
fake = Faker()
Faker.seed(42)

skills_pool = ["Python", "JavaScript", "React", "Node.js", "MongoDB", "AI", "ML", "Docker", "Kubernetes", "DevOps"]
languages = ["en", "ar"]

client = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"))
db = client["linked_mvp"]
users = db["users"]

def seed_users(n=10000):
    users.delete_many({})  # Optional: clean existing users
    data = []

    for _ in range(n):
        user = {
            "name": fake.name(),
            "email": fake.email(),
            "headline": fake.job(),
            "skills": random.sample(skills_pool, k=random.randint(3, 6)),
            "experience": fake.paragraph(nb_sentences=3),
            "summary": fake.text(max_nb_chars=180),
            "photoUrl": "",
            "cvUrl": "",
            "language": random.choice(languages)
        }
        data.append(user)

    users.insert_many(data)
    print(f"✅ Seeded {n} users.")

if __name__ == "__main__":
    seed_users()
