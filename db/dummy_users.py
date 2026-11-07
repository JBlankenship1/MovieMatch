# Seeds dummy users with pre-hashed or raw passwords into Supabase.
# To run: make users
import os
import sys
from pathlib import Path
import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import execute_values

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")

if not DB_URL:
    raise ValueError("DATABASE_URL is missing from your .env")

# Dummy Users
DUMMY_USERS = [
    {
        "user_id": 1,
        "username": "dexter",
        "password_hash": "$argon2id$v=19$m=65536,t=3,p=4$jr4W1qOCDYeW81hhuiPqbg$U9SgcoQGRh7jyuTVfWrzj38YYwEaoBvbaIiY5xRDWjg",
    },
    {
        "user_id": 2,
        "username": "john_doe",
        "password_hash": "$argon2id$v=19$m=65536,t=3,p=4$vvp6OzNwH0KEa+jDjE+0ZQ$QTQhp9B9e9K5Pdo7MNn8kThEnWlrQYDisHM9cYX60AU",
    },
    {
        "user_id": 3,
        "username": "moviefan",
        "password_hash": "$argon2id$v=19$m=65536,t=3,p=4$RH98JG9qN1/ceFEzud6QEw$Tn1Gq4JpkMp/i215LKhhxvi6Yy3wznhIFKKSS+EfJeY",
    },
]

# Dummmy User Data
DUMMY_USER_DATA = [
    {
        "user_id": 1,
        "username": "dexter",
        "favorite_movies": ["Pet Sematary", "The Shawshank Redemption", "Oppenheimer"],
        "favorite_genres": ["Horror", "Drama", "Thriller"],
    },
    {
        "user_id": 2,
        "username": "john_doe",
        "favorite_movies": ["Moana", "Show Dogs", "Hocus Pocus"],
        "favorite_genres": ["Animation", "Comedy", "Family"],
    },
    {
        "user_id": 3,
        "username": "moviefan",
        "favorite_movies": ["Dune: Part Three", "Project Hail Mary", "Avengers: Doomsday"],
        "favorite_genres": ["Science Fiction", "Action", "Adventure"],
    },
]

USERS_SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
"""

# 1:1 relationship with users (DONT CHANGE ORDER)
USERDATA_SCHEMA = """
CREATE TABLE IF NOT EXISTS userdata (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    username TEXT,
    favorite_movies TEXT[] DEFAULT '{}',
    favorite_genres TEXT[] DEFAULT '{}',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
"""

UPSERT_USERS = """
INSERT INTO users (id, username, password_hash)
VALUES %s
ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    password_hash = EXCLUDED.password_hash;
"""

UPSERT_USERDATA = """
INSERT INTO userdata (user_id, username, favorite_movies, favorite_genres)
VALUES %s
ON CONFLICT (user_id) DO UPDATE SET
    username = EXCLUDED.username,
    favorite_movies = EXCLUDED.favorite_movies,
    favorite_genres = EXCLUDED.favorite_genres,
    updated_at = CURRENT_TIMESTAMP;
"""

def seed_users():
    # 
    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    try:
        with conn.cursor() as cur:
            cur.execute(USERS_SCHEMA)
            cur.execute(USERDATA_SCHEMA)

            user_rows = []
            for u in DUMMY_USERS:
                user_id = u.get("user_id") or u.get("id")
                pwd_hash = u.get("password_hash")

                user_rows.append((user_id, u["username"], pwd_hash))

            execute_values(cur, UPSERT_USERS, user_rows)

            cur.execute("SELECT setval(pg_get_serial_sequence('users', 'id'), coalesce(max(id), 1)) FROM users;")

            userdata_rows = [
                (
                    d.get("user_id") or d.get("id"),
                    d.get("username"),
                    d.get("favorite_movies", []),
                    d.get("favorite_genres", []),
                )
                for d in DUMMY_USER_DATA
            ]
            print(f"Userdata: {userdata_rows}")
            print(f"Userrows: {user_rows}")
            execute_values(cur, UPSERT_USERDATA, userdata_rows)

        conn.commit()
        print(f"Successfully seeded {len(user_rows)} users and {len(userdata_rows)} userdata records.")
    finally:
        conn.close()

if __name__ == "__main__":
    seed_users()
