# To install requests package,      run python -m pip install requests
# To install dotenv package,          run python -m pip install python-dotenv
# To install psycopg2-binary package, run python -m pip install psycopg2-binary
# python -m venv .venv
# UPDATE: Handeling with makefile ^

import os
import sys
import time
from datetime import date

import psycopg2
import requests
from dotenv import load_dotenv
from psycopg2.extras import execute_values

load_dotenv()

TOKEN = os.getenv("TMDB_API_READ_TOKEN")

# --- DATABASE CONFIGURATION (Supabase Migration) ---
# Previous local Docker fallback (commented out):
# DB_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:11515/testdb")

DB_URL = os.getenv("DATABASE_URL")

if not TOKEN:
    raise ValueError("TMDB_API_READ_TOKEN is missing from your .env")

if not DB_URL:
    raise ValueError("DATABASE_URL is missing from your .env (Supabase connection string required)")

URL = "https://api.themoviedb.org/3/genre/movie/list"
session = requests.Session()
session.headers.update({"Authorization": f"Bearer {TOKEN}", "accept": "application/json"})

SCHEMA = """
CREATE TABLE IF NOT EXISTS genres (
    id INTEGER PRIMARY KEY,
    genre TEXT NOT NULL
);
"""

UPSERT = """
INSERT INTO genres (id, genre)
VALUES %s
ON CONFLICT (id) DO UPDATE SET genre = EXCLUDED.genre
"""


# 40 REQ/SEC
def get(params):
    for _ in range(5):
        r = session.get(URL, params=params, timeout=20)
        if r.status_code == 429:  # rate limited, wait and retry
            time.sleep(int(r.headers.get("Retry-After", 2)))
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError("RETRY TIMEOUT")


def load(conn):
    data = get({"language": "en"})
    rows = [(g["id"], g["name"]) for g in data["genres"]]
    with conn.cursor() as cur:
        execute_values(cur, UPSERT, rows)
    conn.commit()
    return len(rows)


def main():
    # PostgreSQL connection (Supabase)
    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    try:
        with conn.cursor() as cur:
            cur.execute(SCHEMA) # DB Schema
        conn.commit()
        saved = load(conn)
        print(f"{saved} genres saved", flush=True)
    finally:
        # Close postgres connection
        conn.close()

if __name__ == "__main__":
    main()