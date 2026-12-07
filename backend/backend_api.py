#You'll need to run these:
# RUN: make deps to install/update ALL packages
#You can run the server with: uvicorn backend_api:app --reload
#You can also get the fastapi built in test page by running the server and going to 127.0.0.1:8000/docs
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from backend.password_security import hash_password, verify_password            #removed period before password_security to get it working
from backend.authentication import create_access_token, verify_access_token     #same as above before authentication
from model_dev.retrieval_model import main as model_main
from supabase import create_client, Client
from dotenv import load_dotenv
from typing import Optional
import jwt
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
    movies: list[movieInput] = Field(default_factory=list, max_items=5, description="List of movie inputs")
    favorites: Optional[list[movieInput]] = Field(None, description="Selected account favorites and their criteria")

class FavoriteInput(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)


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

bearer_scheme = HTTPBearer(auto_error=False)


def authenticated_user_id(
    credentials: Optional[HTTPAuthorizationCredentials],
) -> int:
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        return int(verify_access_token(credentials.credentials))
    except (jwt.InvalidTokenError, ValueError) as error:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from error


def get_current_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> int:
    return authenticated_user_id(credentials)


def get_favorite_titles(user_id: int) -> list[str]:
    response = (
        supabase.table("userdata")
        .select("favorite_movies")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if not response.data:
        user_response = (
            supabase.table("users")
            .select("id, username")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )
        if not user_response.data:
            raise HTTPException(status_code=404, detail="User not found")
        supabase.table("userdata").insert({
            "user_id": user_id,
            "username": user_response.data[0]["username"],
            "favorite_movies": [],
        }).execute()
        return []
    return response.data[0].get("favorite_movies") or []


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

@app.get("/api/users/me/favorites")
def list_favorites(user_id: int = Depends(get_current_user_id)):
    favorite_titles = get_favorite_titles(user_id)
    if not favorite_titles:
        return []

    response = (
        supabase.table("movies")
        .select("*")
        .in_("title", favorite_titles)
        .execute()
    )
    movies_by_title = {
        movie["title"].casefold(): movie
        for movie in response.data or []
    }

    favorites = []
    for title in favorite_titles:
        movie = movies_by_title.get(title.casefold())
        if movie is None:
            favorites.append({"title": title})
            continue
        favorites.append(movie)
    return favorites


@app.post("/api/users/me/favorites")
def add_favorite(
    favorite: FavoriteInput,
    user_id: int = Depends(get_current_user_id),
):
    title = favorite.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Movie title cannot be blank")

    movie_response = (
        supabase.table("movies")
        .select("title")
        .ilike("title", title)
        .limit(1)
        .execute()
    )
    if (
        not movie_response.data
        or movie_response.data[0]["title"].casefold() != title.casefold()
    ):
        raise HTTPException(status_code=404, detail="Movie not found")
    canonical_title = movie_response.data[0]["title"]

    favorite_titles = get_favorite_titles(user_id)
    if not any(title.casefold() == canonical_title.casefold() for title in favorite_titles):
        favorite_titles.append(canonical_title)

    response = (
        supabase.table("userdata")
        .update({"favorite_movies": favorite_titles})
        .eq("user_id", user_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=404, detail="User data not found")
    return {"title": canonical_title}


@app.delete("/api/users/me/favorites")
def remove_favorite(
    favorite: FavoriteInput,
    user_id: int = Depends(get_current_user_id),
):
    title = favorite.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Movie title cannot be blank")
    favorite_titles = get_favorite_titles(user_id)
    updated_titles = [
        favorite_title
        for favorite_title in favorite_titles
        if favorite_title.casefold() != title.casefold()
    ]
    if len(updated_titles) == len(favorite_titles):
        raise HTTPException(status_code=404, detail="Favorite not found")

    response = (
        supabase.table("userdata")
        .update({"favorite_movies": updated_titles})
        .eq("user_id", user_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=404, detail="User data not found")
    return {"favorite_movies": updated_titles}


@app.post("/api/recommendations")
def model_recommendation(
    payload: movieInputList,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
):
    if not payload.movies and not payload.favorites:
        raise HTTPException(
            status_code=422,
            detail="Enter a movie or select at least one saved favorite",
        )
    try:
        movie_inputs = [movie.model_dump() for movie in payload.movies]
        user_id = (
            authenticated_user_id(credentials)
            if credentials is not None
            else None
        )
        favorite_inputs = []
        if payload.favorites:
            if user_id is None:
                raise HTTPException(
                    status_code=401,
                    detail="Log in to use account favorites",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            account_titles = {
                title.casefold(): title
                for title in get_favorite_titles(user_id)
            }
            for favorite in payload.favorites:
                title = favorite.title.strip()
                saved_title = account_titles.get(title.casefold())
                if saved_title is None:
                    raise HTTPException(
                        status_code=403,
                        detail="A selected movie is not saved to your account",
                    )
                favorite_inputs.append({
                    "title": saved_title,
                    "criteria": favorite.criteria,
                })
        recommendations = model_main(movie_inputs, favorite_inputs)
        return recommendations

    except HTTPException:
        raise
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
