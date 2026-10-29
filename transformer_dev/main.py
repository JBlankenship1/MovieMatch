#main file, loading data n such
import sys
import os
import random 

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'db')))
import TMDB_API


print("Loading movies from TMDB API...")
movies = TMDB_API.print_movies(TMDB_API.data)
#for movie in movies:
    #print(movie["title"], movie.get("release_date"), movie["id"])

#pretend we trained the model

#get a random movie name
def getRandomMovie():
    random_movie = random.choice(movies)
    #print movie name
    print("random movie name:", random_movie["title"])
    return random_movie

print("random movie:", getRandomMovie())



