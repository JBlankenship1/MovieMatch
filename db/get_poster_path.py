# Retrieves movie poster path from Supabase and fetches/verifies the image from TMDB.
import os
import requests
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500"


def _get_supabase_client() -> Client:
    url = os.environ.get("FAKE_DATABASE_URL") or os.environ.get("SUPABASE_URL")
    key = os.environ.get("DATABASE_SECRET_KEY") or os.environ.get("SUPABASE_KEY")

    if not url or not key:
        raise ValueError("Missing Supabase environment variables.")

    return create_client(url, key)


def get_poster(poster_path: str) -> str | None:
    """Calls TMDB with the poster path to verify/grab the actual image.

    Returns the full image URL if the image is successfully fetched,
    or None if the request fails.
    """
    if not poster_path:
        return None

    # Ensure poster_path has a leading slash
    formatted_path = poster_path if poster_path.startswith("/") else f"/{poster_path}"
    image_url = f"{TMDB_IMAGE_BASE_URL}{formatted_path}"

    try:
        response = requests.get(image_url, timeout=10)
        if response.status_code == 200:
            return image_url
        return None
    except requests.RequestException as e:
        print(f"Error fetching image from TMDB: {e}")
        return None


def get_poster_path(movie_id: int, client: Client | None = None) -> str | None:
    """Grabs the poster path for a movie from Supabase (fails/returns None if null).

    If the path is valid, calls TMDB to fetch/verify the actual image and
    returns the full image URL.
    """
    if not movie_id:
        return None

    supabase_client = client or _get_supabase_client()

    try:
        response = (
            supabase_client
            .table("movies")
            .select("poster_path")
            .eq("id", movie_id)
            .limit(1)
            .execute()
        )
    except Exception as e:
        print(f"Error querying Supabase for movie {movie_id}: {e}")
        return None

    if not response.data:
        return None

    poster_path = response.data[0].get("poster_path")

    # Fail if null or empty path, if valid call TMDB and grab actual image
    if not poster_path:
        return None
    return get_poster(poster_path)
