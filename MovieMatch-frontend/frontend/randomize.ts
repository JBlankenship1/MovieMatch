// TypeScript source for the Randomize page. The browser loads randomize.js.
const RANDOMIZE_API_BASE_URL = window.MOVIEMATCH_API_URL || "http://localhost:8000";

// Expected response shape. The result card displays the title and any available details.
interface Movie {
    id?: number;
    title: string;
    original_title?: string;
    release_date?: string;
    overview?: string;
    popularity?: number;
    vote_average?: number;
    vote_count?: number;
    original_language?: string;
    adult?: boolean;
    poster_path?: string;
    genre_ids?: number[];
}

// Map genre IDs from the API to the names displayed in the result card.
const genreNames: Record<number, string> = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western"
};


// Cache the button and the result fields populated by the request.
const randomizeButton =
    document.getElementById("randomize-button");

const resultContainer =
    document.getElementById("result");

const moviePoster = 
    document.getElementById("movie-poster") as HTMLImageElement | null;

const movieTitle =
    document.getElementById("movie-title");

const movieYear =
    document.getElementById("movie-year");

const movieRating =
    document.getElementById("movie-rating");

const movieOverview =
    document.getElementById("movie-overview");

const movieGenres = 
    document.getElementById("movie-genres");

const errorMessage =
    document.getElementById("error-message");


// Fetch one movie without form input and update the result card with its details
// or an error message.
async function fetchRandomMovie(): Promise<void> {

    if (
        !resultContainer ||
        !moviePoster || 
        !movieTitle ||
        !movieYear ||
        !movieRating ||
        !movieGenres ||
        !movieOverview ||
        !errorMessage
    ) {
        console.error(
            "Randomize page is missing one or more required HTML elements."
        );

        return;
    }


    // Show a loading state and clear any previous movie or error.
    resultContainer.style.display = "flex";

    movieTitle.textContent = "Fetching movie...";
    movieYear.textContent = "";
    movieRating.textContent = "";
    movieGenres.textContent = "";
    movieOverview.textContent = "";
    moviePoster.style.display = "none";
    moviePoster.src = "";
    moviePoster.alt = "";

    errorMessage.textContent = "";
    errorMessage.style.display = "none";


    try {


        // Request a movie from the backend and reject unsuccessful responses.
        const response = await fetch(
            `${RANDOMIZE_API_BASE_URL}/api/movies/random`
        );

        if (!response.ok) {
            throw new Error(
                `Backend returned status ${response.status}`
            );
        }


        const movieData: Movie =
            await response.json();


        // Display the returned movie, filling in optional details when available.
        movieTitle.textContent =
            movieData.title;

        if (movieData.release_date) {
            movieYear.textContent =
                `Released: ${movieData.release_date}`;
        }

        if (movieData.vote_average !== undefined) {
            movieRating.textContent =
                `Rating: ${movieData.vote_average.toFixed(1)} / 10`;
        }

        if(movieData.genre_ids){
            const genres = movieData.genre_ids
                .map((genreId) => genreNames[genreId])
                .filter((genreName) => genreName !== undefined);

            movieGenres.textContent =
                genres.join(" , ");
        }

        if (movieData.overview) {
            movieOverview.textContent =
                movieData.overview;
        }

        if (movieData.poster_path) {

            moviePoster.src = movieData.poster_path.startsWith("http")
                ? movieData.poster_path
                : `https://image.tmdb.org/t/p/w500${movieData.poster_path}`;

            moviePoster.alt =
                `${movieData.title} poster`;

            moviePoster.style.display =
                "block";
        }

    

    } catch (error) {


        movieTitle.textContent =
            "Connection Failed";

        // Show the request failure in the result card.
        errorMessage.style.display =
            "block";

        if (error instanceof Error) {
            errorMessage.textContent =
                error.message;
        } else {
            errorMessage.textContent =
                "An unknown error occurred.";
        }

        console.error(
            "Random movie request failed:",
            error
        );
    }
}


// Start a fresh request on each click.
if (randomizeButton) {

    randomizeButton.addEventListener(
        "click",
        fetchRandomMovie
    );

} else {

    console.error(
        "Could not find the Randomize button."
    );
}
