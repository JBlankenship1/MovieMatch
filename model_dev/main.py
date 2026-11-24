<<<<<<< HEAD
"""
Entry point for model_dev — runs the content-based retrieval demo.

Usage:
    cd MovieMatch
    python -m model_dev.main
"""

from model_dev.retrieval_model import main

if __name__ == "__main__":
    main()
=======
#main file, loading data n such
import sys
import os
import random 

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'db')))
import test_TMDB as TMDB_API
from supabase_query import query_table


print("Loading movies from TMDB API...")
movies = TMDB_API.print_movies(TMDB_API.data)
#for movie in movies:
    #print(movie["title"], movie.get("release_date"), movie["id"])

#pretend we trained the model

#get a random movie name
def getRandomMovie():
    
    random_movie = random.choice(movies)
    return random_movie["title"]

print("random movie:", getRandomMovie())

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

testReq()

>>>>>>> main
