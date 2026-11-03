#main file, loading data n such
import sys
import os
import random 

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'db')))
import test_TMDB as TMDB_API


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



