#You'll need to run these:
#             pip install supabase fastapi uvicorn python-dotenv
#You can run the server with: uvicorn backend_api:app --reload
#You can also get the fastapi built in test page by running the server and going to 127.0.0.1:8000/docs
from fastapi import FastAPI, APIRouter, HTTPException, Query
from pydantic import BaseModel
from backend.password_security import hash_password, verify_password            #removed period before password_security to get it working
from backend.authentication import create_access_token, verify_access_token     #same as above before authentication
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
from dotenv import load_dotenv
from typing import Optional
import random
import requests
import torch    #FIXME: add this to make pip install torch
import torch.nn.functional as F
#from bugs import none

import sys
import os

#FIXME: it shouldnt't be a transformer. Fix after things get renamed
#Connects to the transformer.py file in the transformer_dev folder
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'transformer_dev')))
import main
from transformer_dev.model import ItemTower

# Initialize the model
recommender_model = ItemTower()
recommender_model.eval() # Set to evaluation mode for inference

load_dotenv()           #Load environmental variables
movies = main.movies    #Load movies from transformer

#Initialize a supabase client
url = os.environ.get("FAKE_DATABASE_URL")
key = os.environ.get("DATABASE_SECRET_KEY") 

if not url or not key:
    raise ValueError("Missing Supabase environment variables.")

supabase: Client = create_client(url, key)

#Genre dictionary
tmdb_genre_map = {
    "Adventure": 12, "Fantasy": 14, "Animation": 16, "Drama": 18, "Horror": 27, "Action": 28, "Comedy": 35,
    "History": 26, "Western": 37, "Thriller": 53, "Crime": 80, "Documentary": 90, "Science Fiction": 878,
    "Mystery": 9648, "Music": 10402, "Romance": 10749, "Family": 10751, "War": 10752, "TV Movie": 10770
}

#=============================
# TMDB Helper
#=============================
def get_tmdb_poster(movie_id: int):
    token = os.getenv("TMDB_API_READ_TOKEN")

    if not token:
        return None

    tmdb_url = f"https://api.themoviedb.org/3/movie/{movie_id}"

    headers = {
        "Authorization": f"Bearer {token}",
        "accept": "application/json"
    }

    response = requests.get(
        tmdb_url,
        headers=headers,
        timeout=10
    )

    if response.ok:
        movie_data = response.json()
        return movie_data.get("poster_path")
    return None
#gets a random movie that passes through ML model folder
#def getRandomMovie():
#    return main.getRandomMovie()

#Model helper to format supabase movies into pytorch tensors
def prepare_tensors(movie_list):
    genre_ids_flat = []
    offsets = [0]
    pop_list = []
    
    for movie in movie_list:
        #Handle categorical array of genres
        genres = movie.get('genre_ids', [])
        if not genres:
            genres = [0] # fallback for movies missing genres
        genre_ids_flat.extend(genres)
        offsets.append(offsets[-1] + len(genres))
        
        #Handle popularity scalar
        raw_pop = movie.get('popularity', 0.0)
        pop_list.append([raw_pop / 10000.0]) 

    #Remove the final offset value as required by PyTorch's EmbeddingBag
    offsets = offsets[:-1]
    
    return (
        torch.tensor(genre_ids_flat, dtype=torch.long),
        torch.tensor(offsets, dtype=torch.long),
        torch.tensor(pop_list, dtype=torch.float)
    )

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

#create app
app = FastAPI()

#This lets the frontend talk to the backend while being in different folders.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins during development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

# registers the login endpoint
# login tells the FastAPI to validate incoming JSON using LoginRequest
@app.post("/api/auth/login", response_model=TokenResponse)
def login(credentials: LoginRequest):
    response = (
        supabase.table("users")
        .select("id, username, password_hash")
        .eq("username", credentials.username)
        .limit(1)
        .execute()
    )

    # for a failed authentication
    # if no user is found
    if not response.data:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password",
        )

    user = response.data[0]

    # Uses verify_password helper to compare submitted password against stored hash
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password",
        )

    # creates a JWT for a verified user
    token = create_access_token(str(user["id"]))

    return TokenResponse(access_token=token)

class movie(BaseModel):
    movie_name: str = None
    is_watched: bool = False
    #float incase you wanna rate a movie like 3.5 stars or something ig
    rating: float

#other classes for whatever we need its all up in the air.

#define a new path
@app.get("/")
def root():
    return {"Movie": "Match"}

#takes this limit parameter and uses it to return something specific (10 movies)
#ex url:(using GET instead of POST) 8000/movies?limit=3
@app.get("/movies", response_model=list[dict])
def list_items(limit: int = 10):
    return movies[0:limit]

#Gets a random movie from ML model folder
#@app.get("/movies/random", response_model=dict)
#async def get_random_movie() -> dict:
#    return {"title": main.getRandomMovie()}

#Recommends a movie via the ml model
#FIXME: might be a lot cleaner to do this in main.py
@app.get("/api/users/{user_id}/recommend")
def model_recommendation(user_id: int, limit: int = 5):
    try:
        #Fetch user data from Supabase
        user_response = supabase.table('userdata').select('*').eq('user_id', user_id).execute()
        if not user_response.data:
            raise HTTPException(status_code=404, detail="User not found")
            
        user_data = user_response.data[0]
        favorite_genres = user_data.get('favorite_genres', [])
        favorite_movies = user_data.get('favorite_movies', [])
        if not favorite_movies:
            return []
            
        #Fetch full metadata for the user's favorite movies to build the User Vector
        fav_movies_response = supabase.table('movies').select('*').in_('title', favorite_movies).execute()
        fav_movies_data = fav_movies_response.data
        if not fav_movies_data:
            return []
            
        #Convert favorites to PyTorch tensors and generate the averaged user vector
        with torch.no_grad():
            f_genres, f_offsets, f_pop = prepare_tensors(fav_movies_data)
            fav_item_vectors = recommender_model(f_genres, f_offsets, f_pop)
            user_vector = fav_item_vectors.mean(dim=0, keepdim=True) # Average to single profile vector

        #String genres to IDs for the database query
        genre_ids = [tmdb_genre_map[g] for g in favorite_genres if g in tmdb_genre_map]
        if not genre_ids:
            return []
            
        #Fetch Candidate Movies
        array_string = "{" + ",".join(map(str, genre_ids)) + "}"
        query = supabase.table('movies').select('*').ov('genre_ids', array_string)
        candidate_response = query.order('popularity', desc=True).limit(50).execute()
        
        #Don't recommend a movie the user has already seen
        unseen_candidates = [m for m in candidate_response.data if m['title'] not in favorite_movies]
        if not unseen_candidates:
            return []
            
        #Generate Candidate Vectors and Calculate Cosine Similarity
        with torch.no_grad():
            c_genres, c_offsets, c_pop = prepare_tensors(unseen_candidates)
            candidate_vectors = recommender_model(c_genres, c_offsets, c_pop)
            
            #Compute cosine similarity between the user vector and all candidate vectors
            similarities = F.cosine_similarity(user_vector, candidate_vectors)
            
        #Bind PyTorch similarity scores to the movie dictionaries and sort
        for i, movie in enumerate(unseen_candidates):
            movie['similarity_score'] = similarities[i].item()
            
        unseen_candidates.sort(key=lambda x: x['similarity_score'], reverse=True)
        
        #Return the top N movies, we win
        return unseen_candidates[:limit]

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

#Gets a random movie from database
@app.get("/api/movies/random")
def get_random_movie():
    try:
        # First query gets the number of movies in the table
        count_response = (
            supabase
            .table("movies")
            .select("id", count="exact")
            .limit(1)
            .execute()
        )

        movie_count = count_response.count

        if not movie_count:
            raise HTTPException(
                status_code=404,
                detail="No movies found."
            )

        # Pick a random row number
        random_index = random.randint(
            0,
            movie_count - 1
        )

        # Request only that row
        response = (
            supabase
            .table("movies")
            .select("*")
            .range(random_index, random_index)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="No movie found."
            )

        movie = response.data[0]

        movie["poster_path"] = get_tmdb_poster(movie["id"])
        return movie

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

#Searches for a movie by parameters
@app.get("/api/movies/search")
def search_movies(
    title: Optional[str] = Query(None, description="Title of the movie to search for"),
    limit: int = Query(10, description="Number of movies to return"), #should eventually be adjustable number
    genres: Optional[list[int]] = Query(None, description="List of genre IDs to filter by"),
    min_popularity: Optional[float] = Query(None, description="Minimum popularity score"),
    min_release_date: Optional[str] = Query(None, description="Minimum release date (YYYY-MM-DD)"),
    max_release_date: Optional[str] = Query(None, description="Maximum release date (YYYY-MM-DD)")
):
    try:
        #Initialize a query
        query = supabase.table('movies').select('*')
        
        #Append to query by filters
        if title:
            query = query.ilike('title', title) #ilike for better matching
        if genres:
            #Expecting a list of genre id's. The user doesn't know these
            #Convert to the format PostgREst wants '{1,2}'
            array_string = "{" + ",".join(map(str, genres)) + "}"
            
            #Finds all movies that have at least one of the genres in the list
            query = query.ov('genre_ids', array_string)
        if min_popularity is not None:
            query = query.gte('popularity', min_popularity)
        if min_release_date:
            #Depends on frontend implementation, but lets assume we are given string YYYY-MM-DD 
            query = query.lte('release_date', min_release_date)
        if max_release_date:
            query = query.lte('release_date', max_release_date)
            
        #Sort by popularity and limit the results
        response = query.order('popularity', desc=True).limit(limit).execute()
        
        if response.data:
            return response.data
            
        return [] #Or return empty list if no movies match the filters
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

#Autocompletes movie names that user is currently typing
@app.get("/api/movies/autocomplete")
def autocomplete(partial_title: str):
    try:
        #Initialize a query
        query = supabase.table('movies').select('title')

        #Get the top 10 movies that contain the given string somewhere in its title
        response = query.ilike('title', f'%{partial_title}%').limit(10).execute()

        if response.data:
            return response.data

        return []

    except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))