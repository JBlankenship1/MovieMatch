#Content-based retrieval model with multi-aspect weighted similarity
#Takes 1-5 movies, each with their own 1-5 ranked criteria
#Finds top 5-10 most similar movies from supabase with a strength score
#To grab: from model_dev.retrieval_model import ContentRetrievalModel


# How it works:
# 1. User picks 1-5 seed movies
# 2. For EACH movie, user picks 1-5 criteria they enjoy about THAT movie (ranked by importance)
# 3. Each seed movie gets its own weighted user profile based on its criteria
# 4. Each candidate is scored against each seed movie's profile separately
# 5. Candidate scores are averaged across all seed movies
# 6. Return top-k (10) with strength scores
NUM_REC = 10

import sys
import os
import math
import threading

import torch
import torch.nn as nn
import torch.nn.functional as F

#Connect to sibling folders (db/)
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from db.supabase_query import query_table


#Genre dictionary pulled from genres table in supabase
def get_genre_map():
    data, error = query_table(
        table="genres",
        columns=["id", "genre"]
    )
    if error:
        print("Failed to fetch genres from Supabase:", error)
        return {}
    return {row["genre"]: row["id"] for row in data}

tmdb_genre_map = get_genre_map()

#Reverse lookup for printing
genre_id_to_name = {v: k for k, v in tmdb_genre_map.items()}

#Criteria
supported_criteria = [
    "genres",           # categorical  - can be multiple
    "keywords",         # categorical  - themes & plot tropes (Should be heavily weighted)
    "director",         # categorical  - director name
    "cast",             # categorical  - top 5 listed actors
    "runtime",          # continuous   - duration (min)
    "popularity",       # continuous   - TMDB popularity score (based on num of ppl rating)
    "vote_average",     # continuous   - average user rating (0-10)
    "era",              # categorical  - decade bucket from release_date
    "vote_count",       # continuous   - num of votes
]

#Hand-weighted positional weights for criteria slots 1 through 5
criteria_weights = [
    1.0,   # pos 1
    0.8,   # pos 2
    0.6,   # pos 3
    0.4,   # pos 4
    0.2,   # pos 5
]

#Weight applied to each favorited seed movie (vs 1.0 per selected movie)
FAVORITE_WEIGHT = 0.6

#Only fetch columns required for scoring 500 candidates; full rows load only for top_k.
MOVIE_FEATURE_COLUMNS = [
    "id",
    "title",
    "genre_ids",
    "keyword_ids",
    "cast_ids",
    "director_id",
    "runtime",
    "popularity",
    "vote_average",
    "release_date",
    "vote_count",
]


# feature encoder
class MovieEncoder(nn.Module):

    def __init__(self, aspect_dim=16, max_genre_id=2048, max_vocab_id=32768):
        super().__init__()
        self.aspect_dim = aspect_dim
        self.max_genre_id = max_genre_id
        self.max_vocab_id = max_vocab_id

        #genre_ids array, varys in length
        self.genre_embedding = nn.EmbeddingBag(num_embeddings = max_genre_id, 
                                               embedding_dim = aspect_dim, mode='mean')
        #keyword_ids array, varys in length
        self.keyword_embedding = nn.EmbeddingBag(num_embeddings = max_vocab_id, 
                                                 embedding_dim = aspect_dim, mode='mean')
        #Director (single entry, not list)
        self.director_embedding = nn.Embedding(num_embeddings = max_vocab_id, 
                                               embedding_dim = aspect_dim)
        #Top cast (array of TMDB person IDs, mean-pooled) NOTE: varys in length as some movies may only have 1-2 actors
        self.cast_embedding = nn.EmbeddingBag(num_embeddings = max_vocab_id, 
                                              embedding_dim = aspect_dim, mode='mean')
        #Scalar projections (1 float -> aspect_dim vector)
        self.runtime_proj = nn.Linear(1, aspect_dim)
        self.pop_proj = nn.Linear(1, aspect_dim)
        self.vote_avg_proj = nn.Linear(1, aspect_dim)
        self.vote_cnt_proj = nn.Linear(1, aspect_dim)

        #Era bucket embedding (0=unknown, 1=pre-1950, 2=1950s, ..., 9=2020s+)
        self.era_embedding = nn.Embedding(num_embeddings = 10, embedding_dim = aspect_dim)


    # ENCODING FACTORS
    #Encode genre sub-vector
    def _encode_genres(self, batch):
        return self.genre_embedding(batch['genre_ids'], batch['genre_offsets'])
    #Encode keyword sub-vector
    def _encode_keywords(self, batch):
        return self.keyword_embedding(batch['keyword_ids'], batch['keyword_offsets'])
    #Encode director sub-vector
    def _encode_director(self, batch):
        return self.director_embedding(batch['director_id'])
    #Encode cast sub-vector
    def _encode_cast(self, batch):
        return self.cast_embedding(batch['cast_ids'], batch['cast_offsets'])
    #Encode runtime sub-vector
    def _encode_runtime(self, batch):
        return torch.relu(self.runtime_proj(batch['runtime']))
    #Encode popularity sub-vector
    def _encode_popularity(self, batch):
        return torch.relu(self.pop_proj(batch['popularity']))
    #Encode vote_average sub-vector
    def _encode_vote_average(self, batch):
        return torch.relu(self.vote_avg_proj(batch['vote_average']))
    #Encode era sub-vector
    def _encode_era(self, batch):
        return self.era_embedding(batch['era'])
    #Encode vote_count sub-vector
    def _encode_vote_count(self, batch):
        return torch.relu(self.vote_cnt_proj(batch['vote_count']))

    
    def forward(self, batch, criteria):
        #Returns a dict mapping each criterion to its (B, aspect_dim) sub-vector
        encoders = {
            'genres': self._encode_genres,
            'keywords': self._encode_keywords,
            'director': self._encode_director,
            'cast': self._encode_cast,
            'runtime': self._encode_runtime,
            'popularity': self._encode_popularity,
            'vote_average': self._encode_vote_average,
            'era': self._encode_era,
            'vote_count': self._encode_vote_count,
        }

        out = {}
        for c in criteria:
            out[c] = encoders[c](batch)
        return out


#Safely parse an integer array from postgres or python
def parse_id_list(raw_val):
    if not raw_val:
        return [0]
    if isinstance(raw_val, str):
        cleaned = raw_val.strip('{}').strip()
        if not cleaned:
            return [0]
        try:
            return [int(x) for x in cleaned.split(',') if x.strip()]
        except ValueError:
            return [0]
    if isinstance(raw_val, list):
        parsed = [int(x) for x in raw_val if isinstance(x, (int, float)) and int(x) >= 0]
        return parsed if parsed else [0]
    return [0]


#Map a release year to a decade bucket index
def year_to_bucket(year):
    if year is None or year < 1900:
        return 0  # unknown / very old
    if year < 1950:
        return 1
    decade = min((year - 1950) // 10, 7)  # 0..7 for 1950s..2020s
    return decade + 2  # bucket 2 = 1950s ... 9 = 2020s+


#Safely pull the year from a date string or datetime
def extract_year(release_date):
    if release_date is None:
        return None
    s = str(release_date)
    try:
        return int(s[:4])
    except (ValueError, IndexError):
        return None


#Map positive TMDB IDs into [1, vocab_size - 1] so 0 remains the unknown bucket.
def bucket_id(raw_id, vocab_size):
    val = int(raw_id)
    if val <= 0:
        return 0
    return (val % (vocab_size - 1)) + 1


#format supabase movies into pytorch tensors
def prepare_batch(movie_list, max_genre_id=2048, max_vocab_id=32768):
    genre_ids_flat = []
    genre_offsets = [0]

    keyword_ids_flat = []
    keyword_offsets = [0]

    cast_ids_flat = []
    cast_offsets = [0]

    director_ids = []
    runtime_list = []
    pop_list = []
    vote_avg_list = []
    era_list = []
    vote_cnt_list = []

    for movie in movie_list:
        #Handle categorical array of genres
        gids = parse_id_list(movie.get('genre_ids'))
        genre_ids_flat.extend([bucket_id(g, max_genre_id) for g in gids])
        genre_offsets.append(genre_offsets[-1] + len(gids))
        #Handle categorical array of keywords
        kw_ids = parse_id_list(movie.get('keyword_ids'))
        keyword_ids_flat.extend([bucket_id(k, max_vocab_id) for k in kw_ids])
        keyword_offsets.append(keyword_offsets[-1] + len(kw_ids))
        #Handle categorical array of top cast
        c_ids = parse_id_list(movie.get('cast_ids'))
        cast_ids_flat.extend([bucket_id(c, max_vocab_id) for c in c_ids])
        cast_offsets.append(cast_offsets[-1] + len(c_ids))
        #Handle director (single ID)
        raw_did = movie.get('director_id') or 0
        director_ids.append(bucket_id(raw_did, max_vocab_id))
        #Handle runtime scalar (normalized by 180 min ~ typical max 3hr)
        raw_rt = movie.get('runtime') or 100
        runtime_list.append([min(max(float(raw_rt) / 180.0, 0.0), 3.0)])
        #Handle popularity scalar
        raw_pop = movie.get('popularity', 0.0)
        pop_list.append([min(float(raw_pop) / 1000.0, 10.0)])
        #Handle vote_average scalar (0-10, normalize to 0-1)
        vote_avg_list.append([float(movie.get('vote_average', 0.0)) / 10.0])
        #Handle era bucket
        era_list.append(year_to_bucket(extract_year(movie.get('release_date'))))
        #Handle vote_count scalar (log-normalize)
        raw_vc = max(int(movie.get('vote_count', 0)), 1)
        vote_cnt_list.append([math.log1p(raw_vc) / 12.0])  # log(50000)~10.8

    #NOTE: Remove the final offset value as required by PyTorch's EmbeddingBag
    genre_offsets = genre_offsets[:-1]
    keyword_offsets = keyword_offsets[:-1]
    cast_offsets = cast_offsets[:-1]

    return {
        'genre_ids': torch.tensor(genre_ids_flat, dtype=torch.long),
        'genre_offsets': torch.tensor(genre_offsets, dtype=torch.long),
        'keyword_ids': torch.tensor(keyword_ids_flat, dtype=torch.long),
        'keyword_offsets': torch.tensor(keyword_offsets, dtype=torch.long),
        'director_id': torch.tensor(director_ids, dtype=torch.long),
        'cast_ids': torch.tensor(cast_ids_flat, dtype=torch.long),
        'cast_offsets': torch.tensor(cast_offsets, dtype=torch.long),
        'runtime': torch.tensor(runtime_list, dtype=torch.float),
        'popularity': torch.tensor(pop_list, dtype=torch.float),
        'vote_average': torch.tensor(vote_avg_list, dtype=torch.float),
        'era': torch.tensor(era_list, dtype=torch.long),
        'vote_count': torch.tensor(vote_cnt_list, dtype=torch.float),
    }


class ContentRetrievalModel:


    def __init__(
        self,
        aspect_dim=16,
        max_genre_id=2048,
        max_vocab_id=32768,
        top_k=10,
        favorite_weight=FAVORITE_WEIGHT,
    ):
        if favorite_weight < 0:
            raise ValueError("favorite_weight must be non-negative.")
        self.encoder = MovieEncoder(
            aspect_dim=aspect_dim,
            max_genre_id=max_genre_id,
            max_vocab_id=max_vocab_id,
        )
        self.encoder.eval() # Set to evaluation mode for inference
        self.encoder.requires_grad_(False)
        self.top_k = top_k
        self.favorite_weight = favorite_weight

    #Main recommendation function
    #movie_inputs is a list of dicts: [{"title": "...", "criteria": ["...", ...]}, ...]
    #favorite_inputs uses the same shape and adds saved movies as recommendation seeds (weighted by favorite_weight).
    #Each movie has its own ranked criteria list (position 1 = most important)
    def recommend(self, movie_inputs, top_k=None, candidate_limit=500, favorite_inputs=None):
        movie_inputs = movie_inputs or []
        favorite_inputs = favorite_inputs or []
        weighted_inputs = [
            *[(inp, 1.0) for inp in movie_inputs],
            *[(inp, self.favorite_weight) for inp in favorite_inputs],
        ]
        if not weighted_inputs:
            raise ValueError("Provide at least one movie or favorite.")
        if len(movie_inputs) > 5:
            raise ValueError("Provide no more than 5 movies.")

        #Validate each seed and its selected criteria.
        for inp, _ in weighted_inputs:
            if 'title' not in inp or 'criteria' not in inp:
                raise ValueError("Each movie input needs 'title' and 'criteria' keys.")
            if not 1 <= len(inp['criteria']) <= 5:
                raise ValueError(f"Provide 1-5 criteria for '{inp['title']}'.")
            for c in inp['criteria']:
                if c not in supported_criteria:
                    raise ValueError(f"Unknown criterion '{c}'. Choose from: {supported_criteria}")

        top_k = top_k or self.top_k
        top_k = max(5, min(top_k, 10))

        #Fetch seed movies from Supabase
        titles = [inp['title'] for inp, _ in weighted_inputs]
        seed_movies = self._fetch_movies_by_title(titles)
        if not seed_movies:
            return []

        # Match fetched movies to their criteria and seed weight, counting duplicate seeds only once.
        seed_pairs = []
        seed_weights = []
        seen_seed_ids = set()
        for inp, seed_weight in weighted_inputs:
            match = None
            for m in seed_movies:
                if m['title'].lower() == inp['title'].lower():
                    match = m
                    break
            if match and match['id'] not in seen_seed_ids:
                seed_pairs.append((match, inp['criteria']))
                seed_weights.append(seed_weight)
                seen_seed_ids.add(match['id'])

        if not seed_pairs:
            return []

        #Fetch candidate movies
        seed_movie_list = [pair[0] for pair in seed_pairs]
        candidates = self._fetch_candidates(seed_movie_list, candidate_limit=candidate_limit)

        #Don't recommend a movie the user already selected
        seed_ids = {m['id'] for m in seed_movie_list}
        candidates = [c for c in candidates if c['id'] not in seed_ids]
        if not candidates:
            return []

        #Generate vectors and calculate per-movie weighted cosine similarity
        with torch.no_grad():
            scores = self._score_candidates(seed_pairs, candidates, seed_weights=seed_weights)

        #Bind similarity scores to the movie dictionaries and sort
        for i, movie in enumerate(candidates):
            movie['score'] = round(scores[i].item(), 4)

        candidates.sort(key=lambda x: x['score'], reverse=True)

        #Return the top N movies, we win
        top_results = candidates[:top_k]
        self._attach_full_details(top_results)
        return top_results

    #Fetch feature rows for all seed titles in one query (case-insensitive)
    def _fetch_movies_by_title(self, titles):
        unique_titles = list(dict.fromkeys(
            title.strip() for title in titles if title and title.strip()
        ))
        if not unique_titles:
            return []

        escaped_titles = ", ".join(
            "'" + title.lower().replace("'", "''") + "'"
            for title in unique_titles
        )
        data, error = query_table(
            table="movies",
            columns=MOVIE_FEATURE_COLUMNS,
            filters=f"LOWER(title) IN ({escaped_titles})",
        )
        if error:
            print(f"Warning: seed title query failed: {error}")
            return []

        by_lower = {}
        for row in data:
            key = row["title"].lower()
            if key not in by_lower:
                by_lower[key] = row

        all_movies = []
        for title in unique_titles:
            match = by_lower.get(title.lower())
            if match:
                all_movies.append(match)
            else:
                print(f"Warning: movie '{title}' not found in DB.")
        return all_movies

    #Pull candidate movies from Supabase (share at least one genre with seeds)
    def _fetch_candidates(self, seed_movies, candidate_limit=500):
        #Collect all genre IDs from the seed movies
        all_genre_ids = set()
        for m in seed_movies:
            gids = m.get('genre_ids') or []
            if isinstance(gids, str):
                gids = [int(x) for x in gids.strip('{}').split(',') if x.strip()]
            all_genre_ids.update(gids)

        candidates = []

        if all_genre_ids:
            #Finds all movies that have at least one of the genres in the list
            array_string = "{" + ",".join(map(str, all_genre_ids)) + "}"
            data, error = query_table(
                table="movies",
                columns=MOVIE_FEATURE_COLUMNS,
                filters=(
                    f"genre_ids && '{array_string}'"
                    f" ORDER BY popularity DESC LIMIT {candidate_limit}"
                ),
            )
            if not error and data:
                candidates = data

        #Fallback: if genre filter gave too few, grab top-popularity
        if len(candidates) < 50:
            data, error = query_table(
                table="movies",
                columns=MOVIE_FEATURE_COLUMNS,
                filters=f"1=1 ORDER BY popularity DESC LIMIT {candidate_limit}",
            )
            if not error and data:
                seen = {c['id'] for c in candidates}
                for row in data:
                    if row['id'] not in seen:
                        candidates.append(row)
                        seen.add(row['id'])

        return candidates

    #Fetch full display columns only for the final top-k recommendations.
    def _attach_full_details(self, movies):
        missing_ids = [
            int(m['id']) for m in movies
            if 'id' in m and 'overview' not in m
        ]
        if not missing_ids:
            return

        id_list = ", ".join(str(mid) for mid in missing_ids)
        data, error = query_table(
            table="movies",
            columns=None,
            filters=f"id IN ({id_list})",
        )
        if error or not data:
            return

        details_by_id = {row['id']: row for row in data}
        for movie in movies:
            full_row = details_by_id.get(movie.get('id'))
            if full_row:
                score = movie.get('score')
                movie.update(full_row)
                if score is not None:
                    movie['score'] = score

    #Score all candidates against each seed movie's per-movie weighted profile
    #Then take a weighted average across all seed movies
    def _score_candidates(self, seed_pairs, candidates, seed_weights=None):
        if seed_weights is None:
            seed_weights = [1.0] * len(seed_pairs)
        elif len(seed_weights) != len(seed_pairs):
            raise ValueError("seed_weights must match the length of seed_pairs.")

        num_candidates = len(candidates)
        #Accumulate scores from each seed movie
        accumulated_scores = torch.zeros(num_candidates)
        total_seed_weight = 0.0

        #Collect all unique criteria across all seed movies (for encoding candidates once)
        all_criteria = set()
        for _, criteria in seed_pairs:
            all_criteria.update(criteria)
        all_criteria = list(all_criteria)

        #Encode candidates once for all criteria
        cand_batch = prepare_batch(
            candidates,
            max_genre_id=self.encoder.max_genre_id,
            max_vocab_id=self.encoder.max_vocab_id,
        )
        cand_aspects = self.encoder(cand_batch, all_criteria)

        #Score each seed movie independently with its own criteria + weights
        for (seed_movie, criteria), seed_weight in zip(seed_pairs, seed_weights):
            #Encode this single seed movie
            seed_batch = prepare_batch(
                [seed_movie],
                max_genre_id=self.encoder.max_genre_id,
                max_vocab_id=self.encoder.max_vocab_id,
            )
            seed_aspects = self.encoder(seed_batch, criteria)

            #This seed movie's profile vector is just itself (batch size 1)
            #Apply weighted cosine similarity using THIS movies criteria ranking
            movie_scores = torch.zeros(num_candidates)
            weight_sum = 0.0

            for pos, criterion in enumerate(criteria):
                w = criteria_weights[pos]  # positional weight based on ranking
                weight_sum += w

                seed_vec = seed_aspects[criterion]   # (1, D)
                cand_vecs = cand_aspects[criterion]   # (N, D)

                #Compute cosine similarity between this seed and all candidates
                cos_sim = F.cosine_similarity(seed_vec, cand_vecs, dim=1)  # (N,)

                #Shift to [0, 1] range for a cleaner strength score
                cos_sim = (cos_sim + 1.0) / 2.0

                movie_scores += w * cos_sim

            #Normalize this seed movie's scores to [0, 1]
            if weight_sum > 0:
                movie_scores /= weight_sum

            accumulated_scores += seed_weight * movie_scores
            total_seed_weight += seed_weight

        #Weighted average across all seed movies
        if total_seed_weight > 0:
            final_scores = accumulated_scores / total_seed_weight
        else:
            final_scores = accumulated_scores

        return final_scores


_DEFAULT_MODEL = None
_MODEL_LOCK = threading.Lock()


def get_retrieval_model():
    global _DEFAULT_MODEL
    if _DEFAULT_MODEL is None:
        with _MODEL_LOCK:
            if _DEFAULT_MODEL is None:
                _DEFAULT_MODEL = ContentRetrievalModel(top_k=NUM_REC)
    return _DEFAULT_MODEL


def main(movie_inputs=None, favorite_inputs=None):
    print("Model test")

    model = get_retrieval_model()
    if movie_inputs is None and not favorite_inputs:
        movie_inputs = [{"title": "Inception", "criteria": ["genres"]}]
    movie_inputs = movie_inputs or []
    favorite_inputs = favorite_inputs or []

    print(f'Inputs in for movie (only works on localhost) {movie_inputs}.\n')
    print(f'Inputs in for favorites (only works on localhost) {favorite_inputs}.\n')

    print("\nSeed movies:")
    for inp in movie_inputs:
        weighted = list(zip(inp['criteria'], criteria_weights[:len(inp['criteria'])]))
        print(f"  {inp['title']} (weight=1.0): {weighted}")
    for inp in favorite_inputs:
        weighted = list(zip(inp['criteria'], criteria_weights[:len(inp['criteria'])]))
        print(f"  {inp['title']} (favorite weight={model.favorite_weight}): {weighted}")
    print("-" * 60)

    results = model.recommend(
        movie_inputs=movie_inputs,
        favorite_inputs=favorite_inputs,
        top_k=10,
    )

    if not results:
        print("No recommendations found.")
        return []
    if len(results) != NUM_REC:
        print("Errror in grabbing movies, number of rec does not equal requested k-val")
    print(f"\nTop {len(results)} Recommendations:\n")

    for rank, movie in enumerate(results, 1):
        genres = movie.get('genre_ids', [])
        if isinstance(genres, list):
            genre_names = [genre_id_to_name.get(g, str(g)) for g in genres]
        else:
            genre_names = [str(genres)]

        print(
            f"{rank:>2}. {movie['title']:<40s}  "
            f"score={movie['score']:.4f}  "
            f"rating={movie.get('vote_average', '?')}  "
            f"director={movie.get('director', '?')}  "
            f"pop={movie.get('popularity', 0):.4f}  "
            f"genres={genre_names}"
        )
    print(f"\n")

    return results


if __name__ == "__main__":
    main(movie_inputs=[], favorites_inputs=[])
