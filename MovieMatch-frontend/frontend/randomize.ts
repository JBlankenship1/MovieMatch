//=======================
//Randomize page elemnts
//=======================

// locate the random button from the html
const randomizeButton = document.getElementById("randomize-button");

// find the paragraph where the selected movie will display
const randomMovieOutput = document.getElementById("random-movie-output");


// only add the behavior if both html elements are there
if (randomizeButton && randomMovieOutput) {
    randomizeButton.addEventListener("click", async () => {

        // Let the user know a request is being made
        randomMovieOutput.textContent = "Loading...";

        try {
            // Request a random movie from the FastAPI backend
            const response = await fetch(
                "http://127.0.0.1:8000/movies/random"
            );

            // HTTP responses like 404 or 500 do NOT automatically
            // cause fetch() to throw an error, so check manually.
            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            // Convert the JSON response into a JavaScript object
            const movie = await response.json();

            // Display the returned movie title
            randomMovieOutput.textContent = movie.title;

        } catch (error) {
            // Show something useful instead of leaving "Loading..."
            randomMovieOutput.textContent =
                "Could not load a random movie.";

            // Give developers more detail in the browser console
            console.error("Random movie request failed:", error);
        }
    });
}