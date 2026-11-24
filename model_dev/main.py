"""
Main module for model_dev.

Provides movie data (used by backend_api) and a CLI entry point for the
content-based retrieval demo.

Usage:
    cd MovieMatch
    python -m model_dev.main
"""

import sys
import os
import random

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'db')))
import test_TMDB as TMDB_API
from supabase_query import query_table

# Load movies — backend_api.py reads this via `main.movies`
print("Loading movies from TMDB API...")
movies = TMDB_API.print_movies(TMDB_API.data)

#get a random movie name
def getRandomMovie():
    random_movie = random.choice(movies)
    return random_movie["title"]

def testReq():
    data, error = query_table(
        table="genres",
        columns=["id", "genre"],
        filters="id > 10000",
    )

    if error:
        print("Query failed:", error)
    else:
        print(f"Found {len(data)} genres with id > 10000:")
        for row in data:
            print(row)

if __name__ == "__main__":
    from model_dev.retrieval_model import main as retrieval_main
    print("random movie:", getRandomMovie())
    testReq()
    retrieval_main()
