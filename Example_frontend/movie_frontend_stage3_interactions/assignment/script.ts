interface Movie {
    id: number;
    title: string;
    releaseYear: number;
    poster: string;
    description: string;
    genres: string[];
    actors: string[];
    rating: number;
}

const movies: Movie[] = [
    {
        id: 101,
        title: "Orbit Lost",
        releaseYear: 2018,
        poster: "assets/orbit-lost.svg",
        description: "A damaged research ship must find a path home before its power reserves fail.",
        genres: ["Science Fiction", "Adventure"],
        actors: ["Maya Reed", "Jon Bell", "Tara Quinn"],
        rating: 8.1
    },
    {
        id: 202,
        title: "Midnight Platform",
        releaseYear: 2020,
        poster: "assets/midnight-platform.svg",
        description: "A commuter discovers that the final train each night stops at a station that should not exist.",
        genres: ["Mystery", "Thriller"],
        actors: ["Elena Park", "Marcus Vale"],
        rating: 7.8
    },
    {
        id: 303,
        title: "Red Valley",
        releaseYear: 2016,
        poster: "assets/red-valley.svg",
        description: "Two siblings return to their hometown and uncover a decades-old secret buried beneath an abandoned mine.",
        genres: ["Drama", "Mystery"],
        actors: ["Nora Hale", "Evan Cole", "Priya Shah"],
        rating: 8.4
    },
    {
        id: 404,
        title: "Second Sunrise",
        releaseYear: 2023,
        poster: "assets/second-sunrise.svg",
        description: "Scientists race to understand a strange atmospheric event that causes the sun to rise twice each morning.",
        genres: ["Science Fiction", "Drama"],
        actors: ["Caleb Stone", "Iris Chen"],
        rating: 8.0
    },
    {
        id: 505,
        title: "Paper Kingdom",
        releaseYear: 2019,
        poster: "assets/paper-kingdom.svg",
        description: "A struggling illustrator finds that characters from her unfinished graphic novel have begun appearing in the real world.",
        genres: ["Fantasy", "Comedy", "Drama"],
        actors: ["Lena Brooks", "Owen Price", "Samir Khan"],
        rating: 7.6
    }
];

function movieCardHTML(movie: Movie): string {
    /*
    TODO 1 — Build one complete movie card.

    Preserve the Stage 2 information:
    - poster
    - title
    - year
    - description
    - genres
    - actors
    - rating

    NEW Stage 3 requirements:
    - use <article class="movie-card"> instead of a generic div
    - add a <div class="movie-actions"> containing THREE buttons:
        Like
        Dislike
        Watched
    - every button must:
        * use type="button"
        * have a useful class such as like-button / dislike-button / watched-button
        * have data-movie-id="${movie.id}"
    - add a status paragraph after the buttons:
        class="movie-status"
        id="status-${movie.id}"
        initial text: No reaction yet.
    */
    return `
     <article class="movie-card">
        <img src="${movie.poster}" alt="${movie.title} poster">
        <h2>${movie.title}</h2>
        <p>${movie.releaseYear}</p>
        <p>${movie.description}</p>
        <p>${movie.genres.join(", ")}</p>
        <p>${movie.actors.join(", ")}</p>
        <p>${movie.rating}</p>

        <div class="movie-actions">
            <button
                type="button"
                class="like-button"
                data-movie-id="${movie.id}">
                Like
            </button>

            <button
                type="button"
                class="dislike-button"
                data-movie-id="${movie.id}">
                Dislike
            </button>

            <button
                type="button"
                class="watched-button"
                data-movie-id="${movie.id}">
                Watched
            </button>
        </div>

        <p class="movie-status" id="status-${movie.id}">
            No reaction yet.
        </p>
        
    </article>
    `;
}

function renderMovies(movies: Movie[]): void {
    const container = document.getElementById("movie-container");

    if (!container) {
        return;
    }

    if (movies.length === 0) {
        container.innerHTML = "No movies found.";
        return;
    }

    let html = "";

    for (const movie of movies) {
        html += movieCardHTML(movie);
    }

    container.innerHTML = html;
}

function attachMovieButtonListeners(): void {
    /*
    TODO 2 — LIKE buttons

    1. Find all .like-button elements with querySelectorAll<HTMLButtonElement>().
    2. Loop over them.
    3. Add a click listener to each one.
    4. Read button.dataset.movieId.
    5. Find the matching status element: status-<movieId>.
    6. Change the status text to: "You liked this movie."
    7. Add a CSS class named "selected" to the clicked button.
    */
    const likeButtons = document.querySelectorAll<HTMLButtonElement>(".like-button");
    for(const likeButton of likeButtons){
        likeButton.addEventListener("click", () => {
            const movieId = likeButton.dataset.movieId;
            const status = document.getElementById(`status-${movieId}`);
            
            if(status){
                status.textContent = "You liked this movie.";
                likeButton.classList.add("selected");
            }
        });
    }

    /*
    TODO 3 — DISLIKE buttons

    Repeat the same overall pattern for .dislike-button.
    Status text: "You disliked this movie."
    Add the "selected" class to the clicked button.
    */
   const dislikeButtons = document.querySelectorAll<HTMLButtonElement>(
    ".dislike-button"
   );
   for(const dislikeButton of dislikeButtons){
    dislikeButton.addEventListener("click", () => {
        const movieId = dislikeButton.dataset.movieId;
        const status = document.getElementById(`status-${movieId}`);

        if(status){
            status.textContent = "You disliked this movie."
            dislikeButton.classList.add("selected");
            
        }
    });
   }


    /*
    TODO 4 — WATCHED buttons

    Repeat the same overall pattern for .watched-button.
    Status text: "Marked as watched."
    Change the button text to "Watched".
    Add the "selected" class.
    */
   const watchedButtons = document.querySelectorAll<HTMLButtonElement>(".watched-button");

   for(const watchedButton of watchedButtons){
    watchedButton.addEventListener("click", () => {
        const movieId = watchedButton.dataset.movieId;
        const status = document.getElementById(`status-${movieId}`);
        if(status){
            status.textContent = "Marked as Watched";
            watchedButton.textContent = "watched";
            watchedButton.classList.add("selected");
        }
    });
   }
}

// TODO 5:
// Call these in the correct order.
// Remember: the buttons must exist before you can attach listeners.
renderMovies(movies);
attachMovieButtonListeners();