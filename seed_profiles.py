import argparse
from pymongo import MongoClient
from faker import Faker
import random
from datetime import date
import os
from dotenv import load_dotenv

# Setup
load_dotenv()
fake = Faker()
Faker.seed(42)

#skills_pool = ["Python", "JavaScript", "React", "Node.js", "MongoDB", "AI", "ML", "Docker", "Kubernetes", "DevOps"]
skills_pool = [
    "Python",
    "JavaScript",
    "React",
    "Node.js",
    "MongoDB",
    "AI",
    "ML",
    "Docker",
    "Kubernetes",
    "DevOps",
]
locations = ["Dubai", "Abu Dhabi", "Sharjah"]
languages = ["en"]
genders = ["male", "female"]

# Mongo connection
client = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"))
db = client["linkedin-mvp"]
users = db["users"]

def calculate_age(dob):
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

def get_photo_url(gender, age):
    group = "men" if gender == "male" else "women"
    if age < 20:
        index = random.randint(10, 25)
    elif age < 35:
        index = random.randint(26, 50)
    elif age < 50:
        index = random.randint(51, 75)
    else:
        index = random.randint(76, 99)
    return f"https://randomuser.me/api/portraits/{group}/{index}.jpg"

def seed_users(n):
    data = []
    attempts = 0
    while len(data) < n and attempts < n * 2:
        gender = random.choice(genders)
        dob = fake.date_of_birth(minimum_age=18, maximum_age=65)
        age = calculate_age(dob)
        email = fake.unique.email()

        if users.find_one({"email": email}):
            attempts += 1
            continue

        user = {
            "name": fake.name_male() if gender == "male" else fake.name_female(),
            "email": email,
            "password": "$2b$12$7dQhf3Et5TD/EXAMPLEHASHx7y6SaQaFS",  # bcrypt for "test1234"
            "role": "user",
            "headline": fake.job(),
            "skills": random.sample(skills_pool, k=random.randint(3, 6)),
            "experience": fake.paragraph(nb_sentences=3),
            "summary": fake.text(max_nb_chars=180),
            "language": "en",
            "gender": gender,
            "dob": dob.isoformat(),
            "photoUrl": get_photo_url(gender, age),
            "cvUrl": "",
            "location": random.choice(locations),       
         }
        data.append(user)
        attempts += 1

   # Add specific car repair professionals for testing
    car_profiles = [
        {
            "name": "Ahmed Mechanic",
            "email": "ahmed.mechanic@example.com",
            "password": "$2b$12$7dQhf3Et5TD/EXAMPLEHASHx7y6SaQaFS",
            "role": "user",
            "headline": "Auto Mechanic",
            "skills": ["mechanic", "engine repair", "diagnostics"],
            "experience": "Experienced auto mechanic specializing in accident repairs.",
            "summary": "Expert in engine and body repairs after collisions.",
            "language": "en",
            "gender": "male",
            "dob": fake.date_of_birth(minimum_age=25, maximum_age=45).isoformat(),
            "photoUrl": get_photo_url("male", 30),
            "cvUrl": "",
            "location": "Dubai",
        },
        {
            "name": "Sara Denter",
            "email": "sara.denter@example.com",
            "password": "$2b$12$7dQhf3Et5TD/EXAMPLEHASHx7y6SaQaFS",
            "role": "user",
            "headline": "Auto Body Denter",
            "skills": ["denting", "frame alignment", "welding"],
            "experience": "Skilled in removing dents and restoring vehicle bodies.",
            "summary": "Provides denting services for all car types.",
            "language": "en",
            "gender": "female",
            "dob": fake.date_of_birth(minimum_age=25, maximum_age=40).isoformat(),
            "photoUrl": get_photo_url("female", 28),
            "cvUrl": "",
            "location": "Dubai",
        },
        {
            "name": "Omar Painter",
            "email": "omar.painter@example.com",
            "password": "$2b$12$7dQhf3Et5TD/EXAMPLEHASHx7y6SaQaFS",
            "role": "user",
            "headline": "Auto Painter",
            "skills": ["painting", "color matching", "spray booth"],
            "experience": "Professional car painter with high quality finishes.",
            "summary": "Specializes in accident repaint jobs and custom colors.",
            "language": "en",
            "gender": "male",
            "dob": fake.date_of_birth(minimum_age=30, maximum_age=50).isoformat(),
            "photoUrl": get_photo_url("male", 35),
            "cvUrl": "",
            "location": "Dubai",
        },
    ]
    data.extend(car_profiles)

    if data:
        users.insert_many(data)
        print(f"✅ Seeded {len(data)} new users.")
    else:
        print("ℹ️ No users added (duplicates or other errors).")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed fake LinkedIn-MVP users")
    parser.add_argument("-n", "--number", type=int, default=5, help="Number of profiles to create")
    args = parser.parse_args()
    seed_users(args.number)
