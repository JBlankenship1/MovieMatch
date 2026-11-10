// ========================================
// 1. FIND THE FORM AND ITS CONTROLS
// ========================================

const recommendationForm = document.querySelector("#recommendation-form");
const movieRows = document.querySelector("#movie-rows");
const movieRowTemplate = document.querySelector("#movie-row-template");
const addMovieButton = document.querySelector("#add-movie");
const criteriaStatus = document.querySelector("#criteria-status");
const criteriaPreview = document.querySelector("#criteria-preview");


// ========================================
// 2. ADD MOVIE ROWS
// ========================================

function addMovieRow(moveFocus = true) {
    const row = movieRowTemplate.content.cloneNode(true);
    movieRows.appendChild(row);

    if (moveFocus) {
        movieRows.lastElementChild.querySelector('[name="movie"]').focus();
    }
}

addMovieButton.addEventListener("click", () => {
    addMovieRow();
});

// Start with one empty row.
addMovieRow(false);


// ========================================
// 3. REMOVE MOVIE ROWS
// ========================================

// Listen on the table body so newly added buttons also work.
movieRows.addEventListener("click", event => {
    const removeButton = event.target.closest(".remove-movie");

    if (!removeButton) {
        return;
    }

    removeButton.closest("tr").remove();

    // Always leave at least one row available.
    if (movieRows.children.length === 0) {
        addMovieRow();
    } else {
        addMovieButton.focus();
    }
});


// ========================================
// 4. COLLECT AND VALIDATE THE CRITERIA
// ========================================

recommendationForm.addEventListener("submit", event => {
    event.preventDefault();

    const movies = [];

    for (const row of movieRows.querySelectorAll("tr")) {
        const titleInput = row.querySelector('[name="movie"]');
        const title = titleInput.value.trim();

        // The HTML "required" rule rejects an empty field.
        // This also rejects a title containing only spaces.
        if (!title) {
            titleInput.value = "";
            titleInput.reportValidity();
            return;
        }

        const actor = row.querySelector('[name="actor"]').value.trim();
        const genre = row.querySelector('[name="genre"]').value;
        const rating = row.querySelector('[name="rating"]').value;
        const runtime = row.querySelector('[name="runtime"]').value;
        const other = row.querySelector('[name="other"]').value.trim();

        // Include only criteria the user filled in.
        const criteria = {};

        if (actor) criteria.actor = actor;
        if (genre) criteria.genre = genre;
        if (rating) criteria.min_rating = Number(rating);
        if (runtime) criteria.max_runtime_minutes = Number(runtime);
        if (other) criteria.other = other;

        movies.push({
            title: title,
            criteria: criteria
        });
    }

    submitPreferences({ movies: movies });
});

// ========================================
// 5. MODEL INTEGRATION POINT
// ========================================

function submitPreferences(payload) {
    // TODO: Send this payload to your recommendation API.
    // Agree on the endpoint and field names with the backend team.
    // Replace this preview with the returned recommendations.

    criteriaStatus.textContent =
        "Preferences prepared. The recommendation model is not connected yet.";

    criteriaPreview.textContent = JSON.stringify(payload, null, 2);
    criteriaPreview.hidden = false;
}