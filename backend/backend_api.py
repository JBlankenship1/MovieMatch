#You'll need to run these:
# RUN: make deps to install/update ALL packages
#You can run the server with: uvicorn backend_api:app --reload
#You can also get the fastapi built in test page by running the server and going to 127.0.0.1:8000/docs
from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from backend.password_security import hash_password, verify_password            #removed period before password_security to get it working
from backend.authentication import create_access_token, verify_access_token     #same as above before authentication
from model_dev.retrieval_model import main as model_main
from supabase import create_client, Client
from dotenv import load_dotenv
from typing import Optional
import random
import requests
from postgrest.exceptions import APIError
#from bugs import none

import sys
import os

# Connects to the db folder for database helpers
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'db')))
from get_poster_path import get_poster_path

load_dotenv()           #Load environmental variables

#Initialize a supabase client
url = os.environ.get("FAKE_DATABASE_URL")
key = os.environ.get("DATABASE_SECRET_KEY") 

if not url or not key:
    raise ValueError("Missing Supabase environment variables.")

supabase: Client = create_client(url, key)

# Pydantic models for movie input validation
class movieInput(BaseModel):
    title: str = Field(..., description="Title of the movie")
    criteria: list[str] = Field(..., min_items=1, max_items=5, description="List of criteria ranked by importance")
class movieInputList(BaseModel):
    movies: list[movieInput] = Field(..., min_items=1, max_items=5, description="List of movie inputs")
    favorites: Optional[list[movieInput]] = Field(None, min_items=1, max_items=5, description="List of favorite inputs")

# TMDB Helper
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

class RegisterRequest(BaseModel):
    username: str = Field(
        ...,
        min_length=3,
        max_length=40,
        pattern=r"^[A-Za-z0-9_]+$",
    )
    password: str = Field(..., min_length=10, max_length=128)

class RegisterResponse(BaseModel):
    id: int
    username: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

@app.post("/api/auth/register", response_model=RegisterResponse, status_code=201)
def register(credentials: RegisterRequest):
    password_hash = hash_password(credentials.password)

    # Try to insert the new user into the "users" table
    try:
        response = (
            supabase.table("users")
            .insert({
                "username": credentials.username,
                "password_hash": password_hash,
            })
            .execute()
        )
    except APIError as error:
        if error.code == "23505":
            raise HTTPException(
                status_code=409,
                detail="An account with these details already exists",
            ) from error

        raise HTTPException(
            status_code=500,
            detail="Could not create account",
        ) from error
    if not response.data:
        raise HTTPException(
            status_code=500,
            detail="Could not create account",
        ) 
    user = response.data[0]

    # Try to insert corresponding user data into the "userdata" table
    try:
        userdata_response = (
            supabase.table("userdata")
            .insert({
                "user_id": user["id"],
                "username": credentials.username,
            })
            .execute()
        )
    except APIError as error:
        # Purge user's row if userdata failed
        supabase.table("users").delete().eq("id", user["id"]).execute()
        raise HTTPException(
            status_code=500,
            detail="Could not initialize user data",
        ) from error

    return RegisterResponse(
        id=user["id"],
        username=user["username"],
    )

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

#define a new path
@app.get("/")
def root():
    return {"Movie": "Match"}

#Adds a favorite movie to a user's favorite movies
@app.post("/api/users/{user_id}/favorites")
def add_favorite(user_id: int, title: str):
    try:
        existing = (
            supabase.table("userdata")
            .select("favorite_movies")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if not existing.data:
            raise HTTPException(status_code=404, detail="User data not found")

        favorites = existing.data[0].get("favorite_movies") or []
        if title not in favorites:
            favorites.append(title)

        response = (
            supabase.table("userdata")
            .update({"favorite_movies": favorites})
            .eq("user_id", user_id)
            .execute()
        )
        if not response.data:
            raise HTTPException(status_code=404, detail="User data not found")
        return response.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


#Recommends a movie via the ml model 
@app.post("/api/users/{user_id}/recommend")
def model_recommendation(
    user_id: int, #FIXME: currently not used
    payload: movieInputList,
    ):
    try:
        #Convert pydantic models into back into list[dict] and go get recommendation
        movie_inputs = [movie.model_dump() for movie in payload.movies]
        favorite_inputs = (
            [movie.model_dump() for movie in payload.favorites]
            if payload.favorites    
            else []                 #optional, in case no favorites are provided
        )
        
        recommendations = model_main(movie_inputs, favorite_inputs)
        return recommendations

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

        movie["poster_path"] = get_poster_path(movie["id"], supabase)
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
