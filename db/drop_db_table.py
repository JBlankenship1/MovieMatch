# Drops all database tables (children first to respect foreign keys).
# RUN MAKE CLOUD AFTER 
# To run: make drop
import os
import sys
import psycopg2
from dotenv import load_dotenv
from wipe_db_data import get_counts

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")

if not DB_URL:
    raise ValueError("DATABASE_URL is missing from your .env")

TABLE_DROP = '''
DROP TABLE IF EXISTS userdata CASCADE;
DROP TABLE IF EXISTS movie_genres CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS movies CASCADE;
DROP TABLE IF EXISTS genres CASCADE;
'''

# TABLE_QUERIES = {
#     "userdata": "SELECT count(*) FROM userdata;",
#     "movie_genres": "SELECT count(*) FROM movie_genres;",
#     "users": "SELECT count(*) FROM users;",
#     "movies": "SELECT count(*) FROM movies;",
#     "genres": "SELECT count(*) FROM genres;",
# }

def drop_tables():
    conn = psycopg2.connect(DB_URL, connect_timeout=10)
    try:
        with conn.cursor() as cur:
            # Fetch current counts
            counts_before = get_counts(cur)

            print("Current database records:")
            for table, count in counts_before.items():
                print(f"  - {table}: {count:,} rows")

            total_rows = sum(counts_before.values())

            #confirmation prompt
            prompt = input(f"THIS WILL DROP ALL TABLES ({total_rows:,} total records). ARE YOU SURE? (y/n): ").strip().lower()
            if prompt not in ("y", "yes"):
                print("Cancelled.")
                return
            cur.execute(TABLE_DROP)

        conn.commit()
        print("All tables dropped successfully.")
    finally:
        conn.close()

def main():
    drop_tables()

if __name__ == "__main__":
    main()
