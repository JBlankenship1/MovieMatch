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


// ========================================
// Page Elements
// ========================================

// Randomize button
const randomizeButton =
    document.getElementById("randomize-button");

// Container that displays the returned movie
const resultContainer =
    document.getElementById("result");

// Movie title
const movieTitle =
    document.getElementById("movie-title");

// Error message
const errorMessage =
    document.getElementById("error-message");

// Temporary raw JSON output for development/debugging
const rawJson =
    document.getElementById("raw-json");


// ========================================
// Fetch Random Movie
// ========================================

async function fetchRandomMovie(): Promise<void> {

    // Make sure all required HTML elements exist
    if (
        !resultContainer ||
        !movieTitle ||
        !errorMessage ||
        !rawJson
    ) {
        console.error(
            "Randomize page is missing one or more required HTML elements."
        );

        return;
    }


    // ========================================
    // Reset the UI before making the request
    // ========================================

    resultContainer.style.display = "block";

    movieTitle.textContent =
        "Fetching movie...";

    errorMessage.textContent = "";
    errorMessage.style.display = "none";

    rawJson.textContent = "";


    try {

        // ========================================
        // Request Random Movie From Backend
        // ========================================

        const response = await fetch(
            "http://localhost:8000/api/movies/random"
        );


        // fetch() does not automatically throw an error
        // for HTTP errors such as 404 or 500.
        if (!response.ok) {
            throw new Error(
                `Backend returned status ${response.status}`
            );
        }


        // ========================================
        // Convert JSON Response Into Movie Object
        // ========================================

        const movieData: Movie =
            await response.json();


        // ========================================
        // Display Movie
        // ========================================

        movieTitle.textContent =
            movieData.title || "Movie Data Retrieved";

        // Temporary debugging output so we can see
        // exactly what the backend returned.
        rawJson.textContent =
            JSON.stringify(movieData, null, 2);

    } catch (error) {

        // ========================================
        // Handle Request Failure
        // ========================================

        movieTitle.textContent =
            "Connection Failed";

        errorMessage.style.display =
            "block";

        // TypeScript does not automatically know
        // that a caught value is an Error object.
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