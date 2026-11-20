// ========================================
// MovieMatch Randomize Page
// ========================================


// ========================================
// Movie Data Type
// ========================================

// Describes the movie object returned by the backend.
// Most fields are optional for now because the Randomize
// page currently only needs the movie title.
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


// ========================================
// Page Elements
// ========================================

// Randomize button
const randomizeButton =
    document.getElementById("randomize-button");

// Container that displays the returned movie
const resultContainer =
    document.getElementById("result");

const moviePoster = 
    document.getElementById("movie-poster") as HTMLImageElement | null;

// Movie title
const movieTitle =
    document.getElementById("movie-title");

//movie year
const movieYear =
    document.getElementById("movie-year");

//movie rating
const movieRating =
    document.getElementById("movie-rating");

// movie overview
const movieOverview =
    document.getElementById("movie-overview");

const movieGenres = 
    document.getElementById("movie-genres");

// Error message
const errorMessage =
    document.getElementById("error-message");



// ========================================
// Fetch Random Movie
// ========================================

async function fetchRandomMovie(): Promise<void> {

    // Make sure all required HTML elements exist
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


        // ========================================
    // Reset UI
    // ========================================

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

        // ========================================
        // Request Random Movie From Backend
        // ========================================

        const response = await fetch(
            "http://localhost:8000/api/movies/random"
        );

        if (!response.ok) {
            throw new Error(
                `Backend returned status ${response.status}`
            );
        }


        // ========================================
        // Convert Response Into Movie Object
        // ========================================

        const movieData: Movie =
            await response.json();


        // ========================================
        // Display Movie
        // ========================================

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

        // ========================================
        // Handle Request Failure
        // ========================================

        movieTitle.textContent =
            "Connection Failed";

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


// ========================================
// Randomize Button Event
// ========================================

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