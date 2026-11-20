# Fetches movies from TMDB and loads/upserts them into Supabase.
# To run: make movie
# Options:
#   python movie_load_TMDB.py --pages 10        # load first 10 pages (200 movies)
#   python movie_load_TMDB.py --by-year         # load across historical years

import os
import sys
import time
from datetime import date
from concurrent.futures import ThreadPoolExecutor, as_completed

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

DISCOVER_URL = "https://api.themoviedb.org/3/discover/movie"
MOVIE_DETAIL_URL = "https://api.themoviedb.org/3/movie"

session = requests.Session()
session.headers.update({"Authorization": f"Bearer {TOKEN}", "accept": "application/json"})

# Base schema for fresh installs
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
    poster_path TEXT,
    backdrop_path TEXT,
    tagline TEXT,
    runtime INTEGER,
    budget BIGINT DEFAULT 0,
    revenue BIGINT DEFAULT 0,
    keyword_ids INTEGER[] DEFAULT '{}',
    keyword_names TEXT[] DEFAULT '{}',
    director TEXT,
    director_id INTEGER,
    cast_names TEXT[] DEFAULT '{}',
    cast_ids INTEGER[] DEFAULT '{}'
);
"""

# Migration SQL for existing databases so tables upgrade seamlessly without dropping data
MIGRATION_SQL = """
ALTER TABLE movies ADD COLUMN IF NOT EXISTS backdrop_path TEXT;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS tagline TEXT;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS runtime INTEGER;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS budget BIGINT DEFAULT 0;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS revenue BIGINT DEFAULT 0;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS keyword_ids INTEGER[] DEFAULT '{}';
ALTER TABLE movies ADD COLUMN IF NOT EXISTS keyword_names TEXT[] DEFAULT '{}';
ALTER TABLE movies ADD COLUMN IF NOT EXISTS director TEXT;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS director_id INTEGER;
ALTER TABLE movies ADD COLUMN IF NOT EXISTS cast_names TEXT[] DEFAULT '{}';
ALTER TABLE movies ADD COLUMN IF NOT EXISTS cast_ids INTEGER[] DEFAULT '{}';
"""

UPSERT = """
INSERT INTO movies (
    id, title, original_title, release_date, overview, popularity,
    vote_average, vote_count, original_language, adult, genre_ids,
    poster_path, backdrop_path, tagline, runtime, budget, revenue,
    keyword_ids, keyword_names, director, director_id, cast_names, cast_ids
)
VALUES %s
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    popularity = EXCLUDED.popularity,
    vote_average = EXCLUDED.vote_average,
    vote_count = EXCLUDED.vote_count,
    overview = EXCLUDED.overview,
    poster_path = EXCLUDED.poster_path,
    backdrop_path = EXCLUDED.backdrop_path,
    tagline = EXCLUDED.tagline,
    runtime = EXCLUDED.runtime,
    budget = EXCLUDED.budget,
    revenue = EXCLUDED.revenue,
    keyword_ids = EXCLUDED.keyword_ids,
    keyword_names = EXCLUDED.keyword_names,
    director = EXCLUDED.director,
    director_id = EXCLUDED.director_id,
    cast_names = EXCLUDED.cast_names,
    cast_ids = EXCLUDED.cast_ids;
"""


def get_json(url: str, params: dict | None = None) -> dict:
    """Wrapper around GET with retry on rate limit (HTTP 429)."""
    for _ in range(5):
        r = session.get(url, params=params, timeout=20)
        if r.status_code == 429:  # rate limited, wait and retry
            time.sleep(int(r.headers.get("Retry-After", 2)))
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError("TMDB API retry timeout exceeded")


def fetch_movie_details(movie_id: int) -> dict:
    """
    Fetches rich metadata for a single movie:
    - keywords (IDs and names)
    - credits (director, top cast IDs and names)
    - runtime, tagline, budget, revenue, backdrop
    """
    url = f"{MOVIE_DETAIL_URL}/{movie_id}"
    params = {"append_to_response": "keywords,credits"}
    try:
        data = get_json(url, params=params)

        # Keywords
        kw_list = data.get("keywords", {}).get("keywords", [])
        keyword_ids = [k["id"] for k in kw_list if "id" in k]
        keyword_names = [k["name"] for k in kw_list if "name" in k]

        # Credits: Director & Cast
        credits = data.get("credits", {})
        crew = credits.get("crew", [])
        directors = [c for c in crew if c.get("job") == "Director"]
        director = directors[0]["name"] if directors else None
        director_id = directors[0]["id"] if directors else None

        cast = credits.get("cast", [])
        top_cast = cast[:5]
        cast_names = [c["name"] for c in top_cast if "name" in c]
        cast_ids = [c["id"] for c in top_cast if "id" in c]

        return {
            "backdrop_path": data.get("backdrop_path"),
            "tagline": data.get("tagline") or None,
            "runtime": data.get("runtime"),
            "budget": data.get("budget") or 0,
            "revenue": data.get("revenue") or 0,
            "keyword_ids": keyword_ids,
            "keyword_names": keyword_names,
            "director": director,
            "director_id": director_id,
            "cast_names": cast_names,
            "cast_ids": cast_ids,
        }
    except Exception as e:
        # Fallback if movie detail request fails
        return {
            "backdrop_path": None,
            "tagline": None,
            "runtime": None,
            "budget": 0,
            "revenue": 0,
            "keyword_ids": [],
            "keyword_names": [],
            "director": None,
            "director_id": None,
            "cast_names": [],
            "cast_ids": [],
        }


def enrich_movie_batch(results: list[dict]) -> list[tuple]:
    """Concurrently fetches details for a page of movies and formats DB rows."""
    valid_movies = [m for m in results if m.get("release_date")]
    if not valid_movies:
        return []

    # Concurrently fetch movie details (10 worker threads)
    details_map: dict[int, dict] = {}
    with ThreadPoolExecutor(max_workers=10) as executor:
        future_to_id = {
            executor.submit(fetch_movie_details, m["id"]): m["id"]
            for m in valid_movies
        }
        for future in as_completed(future_to_id):
            mid = future_to_id[future]
            try:
                details_map[mid] = future.result()
            except Exception:
                details_map[mid] = fetch_movie_details(0)  # default empty

    rows = []
    for m in valid_movies:
        mid = m["id"]
        d = details_map.get(mid, {})
        rows.append((
            mid,
            m["title"],
            m.get("original_title"),
            m.get("release_date") or None,
            m.get("overview", ""),
            m.get("popularity", 0.0),
            m.get("vote_average", 0.0),
            m.get("vote_count", 0),
            m.get("original_language", ""),
            m.get("adult", False),
            m.get("genre_ids", []),
            m.get("poster_path"),
            d.get("backdrop_path"),
            d.get("tagline"),
            d.get("runtime"),
            d.get("budget", 0),
            d.get("revenue", 0),
            d.get("keyword_ids", []),
            d.get("keyword_names", []),
            d.get("director"),
            d.get("director_id"),
            d.get("cast_names", []),
            d.get("cast_ids", []),
        ))
    return rows


def load(conn, extra: dict | None = None, max_pages: int = 500) -> int:
    """Fetches movies page by page from TMDB discover endpoint and loads into Supabase."""
    page, total, saved = 1, 1, 0
    limit_pages = min(total, max_pages)

    while page <= limit_pages:
        data = get_json(DISCOVER_URL, {
            "language": "en-US",
            "sort_by": "popularity.desc",
            "page": page,
            **(extra or {}),
        })
        total = data.get("total_pages", 1)
        limit_pages = min(total, max_pages)

        rows = enrich_movie_batch(data.get("results", []))
        if rows:
            with conn.cursor() as cur:
                execute_values(cur, UPSERT, rows)
            conn.commit()
            saved += len(rows)

        print(f"Page {page}/{limit_pages}: {saved} movies saved (with keywords & credits)", flush=True)
        page += 1

    return saved


def main():
    # Parse CLI arguments (e.g., --pages 20)
    max_pages = 500
    if "--pages" in sys.argv:
        try:
            idx = sys.argv.index("--pages")
            max_pages = int(sys.argv[idx + 1])
        except (ValueError, IndexError):
            max_pages = 500

    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    try:
        # Apply base schema and run column migrations
        with conn.cursor() as cur:
            cur.execute(SCHEMA)
            cur.execute(MIGRATION_SQL)
        conn.commit()

        if "--by-year" in sys.argv:
            total_loaded = 0
            for year in range(1900, date.today().year + 1):
                n = load(conn, {"primary_release_year": year}, max_pages=max_pages)
                total_loaded += n
                print(f"{year}: {n} movies loaded (total: {total_loaded})")
        else:
            total = load(conn, max_pages=max_pages)
            print(f"Finished! Total movies loaded/updated: {total}")

    finally:
        conn.close()


if __name__ == "__main__":
    main()
