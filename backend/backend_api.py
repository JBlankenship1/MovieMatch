#You'll need pip install fastapi
#            pip install uvicorn
#You can run the server with: uvicorn backend_api:app --reload
#You can also get the fastapi built in test page by running the server and going to 127.0.0.1:8000/docs
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from password_security import hash_password, verify_password
from authentication import create_access_token, verify_access_token
from fastapi.middleware.cors import CORSMiddleware

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'transformer_dev')))
import main

movies = main.movies

def getRandomMovie():
    return main.getRandomMovie()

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

#gets random movie
@app.get("/movies/random", response_model=dict)
async def get_random_movie() -> dict:
    return {"title": main.getRandomMovie()}

#gets the movie
#see http response codes for errors
#ex url: 8000/movies/123
@app.get("/movies/{item_id}", response_model=dict)
def get_item(item_id: int) -> dict:
    #if we have that movie id, send it back!
    for movie_item in movies:
        if movie_item["id"] == item_id:
            return movie_item
    #if not, 404 error or we dont have it
    raise HTTPException(status_code=404, detail="no movie :(")

#gets random movie
@app.get("/movies/random", response_model=dict)
async def get_random_movie() -> dict:
    return {"title": main.getRandomMovie()}
