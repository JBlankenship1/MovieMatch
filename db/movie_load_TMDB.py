# Fetches movies from TMDB and loads/upserts them into Supabase.
# To run: make movie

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
DB_URL = os.getenv("DATABASE_URL")

if not TOKEN:
    raise ValueError("TMDB_API_READ_TOKEN is missing from your .env")

if not DB_URL:
    raise ValueError("DATABASE_URL is missing from your .env (Supabase connection string required)")

URL = "https://api.themoviedb.org/3/discover/movie"
session = requests.Session()
session.headers.update({"Authorization": f"Bearer {TOKEN}", "accept": "application/json"})

SCHEMA = """
CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    original_title TEXT,
    release_date DATE NOT NULL,
    overview TEXT NOT NULL,
    popularity DOUBLE PRECISION NOT NULL,
    vote_average DOUBLE PRECISION NOT NULL,
    vote_count INTEGER NOT NULL,
    original_language TEXT NOT NULL,
    adult BOOLEAN,
    genre_ids INTEGER[] NOT NULL,
    poster_path TEXT
);
"""

UPSERT = """
INSERT INTO movies (id, title, original_title, release_date, overview, popularity,
                    vote_average, vote_count, original_language, adult, genre_ids,
                    poster_path)
VALUES %s
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    popularity = EXCLUDED.popularity,
    vote_average = EXCLUDED.vote_average,
    vote_count = EXCLUDED.vote_count;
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


def load(conn, extra=None):
    page, total, saved = 1, 1, 0
    while page <= min(total, 500): # 500 PAGE LIMIT
        data = get({
            "language": "en-US",
            "sort_by": "popularity.desc",
            "page": page,
            **(extra or {}),
        })
        total = data["total_pages"]
        rows = [
            (
                m["id"], m["title"], m.get("original_title"),
                m.get("release_date") or None, m.get("overview"),
                m.get("popularity"), m.get("vote_average"), m.get("vote_count"),
                m.get("original_language"), m.get("adult"),
                m.get("genre_ids"), m.get("poster_path")
            )
            for m in data["results"]
            if m.get("release_date")  # Skip movies with no release date
        ]
        if rows:
            with conn.cursor() as cur:
                execute_values(cur, UPSERT, rows)
            conn.commit()
            saved += len(rows)
        print(f"Page {page}/{min(total, 500)}: {saved} movies saved", flush=True)
        page += 1
    return saved


def main():
    # PostgreSQL connection (Supabase)
    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    with conn.cursor() as cur:
        cur.execute(SCHEMA) # DB Schema
    conn.commit()

    # Movie made in at least 1900
    if "--by-year" in sys.argv:
        for year in range(1900, date.today().year + 1):
            n = load(conn, {"primary_release_year": year})
            print(f"{year}: {n} movies")
    else:
        print(f"Number of movies loaded: {load(conn)}") # Insert movies into db

    # Close postgres connection
    conn.close()

if __name__ == "__main__":
    main()