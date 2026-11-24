#training the model
from supabase import create_client, Client
from fastapi import HTTPException
from transformer_dev.model import ItemTower
import torch
import torch.nn.functional as F
import os

#Initialize a supabase client
url = os.environ.get("FAKE_DATABASE_URL")
key = os.environ.get("DATABASE_SECRET_KEY") 

if not url or not key:
    raise ValueError("Missing Supabase environment variables.")

supabase: Client = create_client(url, key)

#Initialize the model
recommender_model = ItemTower()
recommender_model.eval() # Set to evaluation mode for inference

#Genre dictionary
tmdb_genre_map = {
    "Adventure": 12, "Fantasy": 14, "Animation": 16, "Drama": 18, "Horror": 27, "Action": 28, "Comedy": 35,
    "History": 26, "Western": 37, "Thriller": 53, "Crime": 80, "Documentary": 90, "Science Fiction": 878,
    "Mystery": 9648, "Music": 10402, "Romance": 10749, "Family": 10751, "War": 10752, "TV Movie": 10770
}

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

#Fetch user data from Supabase
def get_user_recommendations(user_id, limit=10):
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
