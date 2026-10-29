#main file, loading data n such
import TMDB_API


movies = TMDB_API.print_movies(TMDB_API.data)
for movie in movies:
    print(movie["title"], movie.get("release_date"), movie["id"])