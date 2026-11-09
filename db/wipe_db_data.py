# Wipes all data from database tables while preserving schemas and relationships.
# To run: make wipe
import os
import sys
import psycopg2
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")

if not DB_URL:
    raise ValueError("DATABASE_URL is missing from your .env")

# Child tables deleted first to satisfy foreign key constraints!!
RECORD_WIPE = """
DELETE FROM userdata;
DELETE FROM movie_genres;
DELETE FROM users;
DELETE FROM movies;
DELETE FROM genres;
SELECT setval(pg_get_serial_sequence('users', 'id'), 1, false);
"""

GENRES_ROWS = """
SELECT count(*) FROM genres;
"""

MOVIE_GENRES_ROWS = """
SELECT count(*) FROM movie_genres;
"""

MOVIE_ROWS = """
SELECT count(*) FROM movies;
"""

USERS_ROWS = """
SELECT count(*) FROM users;
"""

USERDATA_ROWS = """
SELECT count(*) FROM userdata;
"""

TABLE_QUERIES = {
    "userdata": USERDATA_ROWS,
    "movie_genres": MOVIE_GENRES_ROWS,
    "users": USERS_ROWS,
    "movies": MOVIE_ROWS,
    "genres": GENRES_ROWS,
}


def get_counts(cur):
    """Executes each count query and returns {table: count}."""
    counts = {}
    for table, query in TABLE_QUERIES.items():
        try:
            cur.execute(query)
            counts[table] = cur.fetchone()[0]
        except psycopg2.Error:
            counts[table] = 0
    return counts


def wipe_database():
    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    try:
        with conn.cursor() as cur:
            # 1. Fetch current counts using your SQL queries
            counts_before = get_counts(cur)

            print("Current database records:")
            for table, count in counts_before.items():
                print(f"  - {table}: {count:,} rows")

            total_rows = sum(counts_before.values())
            if total_rows == 0:
                print("\nDatabase is already empty. Nothing to wipe.")
                return

            # 2. Confirmation prompt (interactive mode only)
            prompt = input(f"\nTHIS WILL DELETE {total_rows:,} RECORDS. ARE YOU SURE? (y/n): ").strip().lower()
            if prompt not in ("y", "yes"):
                print("Ccancelled.")
                return
            cur.execute(RECORD_WIPE)

        conn.commit()
        print("\nRecords deleted. Schemas and relationships preserved!!!")

        # 4. Verify post-wipe counts
        with conn.cursor() as cur:
            counts_after = get_counts(cur)
            for table, count in counts_after.items():
                print(f"Table: {table}. Rows: {count}.\n")
    finally:
        conn.close()


def main():
    wipe_database()


if __name__ == "__main__":
    main()
