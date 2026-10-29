#You'll need pip install fastapi
#            pip install uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


#create app
app = FastAPI()

class movie(BaseModel):
    movie_name: str = None
    is_watched: bool = False
    #float incase you wanna rate a movie like 3.5 stars or something ig
    rating: float

#other classes for whatever we need its all up in the air.

items = []

#define a new path
@app.get("/")
def root():
    return {"Hello": "World"}

#creating routes, or urls
@app.post("/items")
def create_item(item: str):
    items.append(item)
    return items

#takes this limit parameter and uses it to return something specific (10 items)
#ex url:(using GET instead of POST) 8000/items?limit=3
@app.get("/items", response_model=list[movie])
def list_items(limit: int = 10):
    return items[0:limit]

#gets the item
#see http response codes for errors
#ex url: 8000/items?item=apple
@app.get("/items/{item_id}", response_model=movie)
def get_item(item_id: int) -> str:
    #if we have that item id, send it back!
    if item_id < len(items):
        return items[item_id]
    #if not, 404 error or we dont have it
    else:
        raise HTTPException(status_code=404, detail="no item :(")