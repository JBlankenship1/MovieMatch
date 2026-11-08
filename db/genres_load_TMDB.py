# Fetches movie genres from TMDB and loads them into Supabase.
# To run: make users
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

URL = "https://api.themoviedb.org/3/genre/movie/list"
session = requests.Session()
session.headers.update({"Authorization": f"Bearer {TOKEN}", "accept": "application/json"})

SCHEMA = """
CREATE TABLE IF NOT EXISTS genres (
    id INTEGER PRIMARY KEY,
    genre TEXT NOT NULL
);
"""

#M-1 relationship table linking each individual genre element to a movie (NESTED GENRES FOR EACH MOVIE):
# movie_id -> movies(id) (many movie_genres rows to 1 movie)
# genre_id -> genres(id) (many movie_genres rows to 1 genre)
MOVIE_GENRES_SCHEMA = """
CREATE TABLE IF NOT EXISTS movie_genres (
    movie_id INTEGER REFERENCES movies(id) ON DELETE CASCADE,
    genre_id INTEGER REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (movie_id, genre_id)
);
"""

UPSERT = """
INSERT INTO genres (id, genre)
VALUES %s
ON CONFLICT (id) DO UPDATE SET genre = EXCLUDED.genre;
"""

# Unnests the genre_ids array from movies and populates the movie_genres table
POPULATE_MOVIE_GENRES = """
INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id AS movie_id, g.genre_id
FROM movies m,
     UNNEST(m.genre_ids) AS g(genre_id)
JOIN genres gen ON gen.id = g.genre_id
ON CONFLICT (movie_id, genre_id) DO NOTHING;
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
    #add row data (must be english)
    data = get({"language": "en"})
    rows = [(g["id"], g["name"]) for g in data["genres"]]
    with conn.cursor() as cur:
        execute_values(cur, UPSERT, rows)
    conn.commit()
    return len(rows)


def link_movie_genres(conn):
    #creates the movie_genres junction table and populates it by expanding the individual genre_id elements from the movies table
    with conn.cursor() as cur:
        #check if movies table exists
        cur.execute("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'movies'
            );
        """)
        movies_exist = cur.fetchone()[0]

        if not movies_exist:
            print("Movies table not found. Please run movie_load_TMDB.py first.")
            return 0

        #create movie_genres junction table
        cur.execute(MOVIE_GENRES_SCHEMA)

        cur.execute(POPULATE_MOVIE_GENRES)
        linked_count = cur.rowcount

    conn.commit()
    return linked_count


def main():
    # PostgreSQL connection (Supabase)
    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    try:
        with conn.cursor() as cur:
            cur.execute(SCHEMA)  # DB Schema
        conn.commit()

        saved = load(conn)
        print(f"{saved} genres saved", flush=True)

        linked = link_movie_genres(conn)
        print(f"{linked} movie-genre relationships linked in movie_genres", flush=True)

    finally:
        # Close postgres connection
        conn.close()

'''Test join for ref:
-- Find all Action movies
SELECT * FROM movies 
JOIN movie_genres ON movies.id = movie_genres.movie_id
WHERE movie_genres.genre_id = 28;'''


if __name__ == "__main__":
    main()
