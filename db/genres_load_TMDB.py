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

URL = "https://api.themoviedb.org/3/genre/movie/list?language=en"
session = requests.Session()
session.headers.update({"Authorization": f"Bearer {TOKEN}", "accept": "application/json"})