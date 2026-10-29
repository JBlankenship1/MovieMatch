# To install requests package,        run python -m pip install requests
# To install dotenv package,          run python -m pip install python-dotenv
# To install psycopg2-binary package, run python -m pip install psycopg2-binary
import requests
import os
from dotenv import load_dotenv
load_dotenv()

# NOTE: Need legal accredidation to TMDB in website


TOKEN = os.getenv("TMDB_API_READ_TOKEN")

if not TOKEN:
    raise ValueError(
        "TMDB_TOKEN is missing. Set your API Read Access Token first."
    )

url = "https://api.themoviedb.org/3/search/movie"

headers = {
    "Authorization": f"Bearer {TOKEN}",
    "accept": "application/json",
}

params = {
    "query": "The Matrix",
    "language": "en-US",
    "page": 1,
}

response = requests.get(
    url,
    headers=headers,
    params=params,
    timeout=20,
)

if response.status_code != 200:
    print("Status:", response.status_code)
    print("TMDB error:", response.text)
    response.raise_for_status()

data = response.json()

def print_movies(data):
    return data["results"]

for movie in data["results"]:
    print(movie["title"], movie.get("release_date"), movie["id"])
