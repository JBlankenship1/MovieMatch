"use strict";

// Main page setup. Cache the recommendation form, its template, and the output areas.
const API_BASE_URL = window.MOVIEMATCH_API_URL || "http://localhost:8000";
const movieRows = document.querySelector("#movie-rows");
const rowTemplate = document.querySelector("#movie-row-template");
const recommendationForm = document.querySelector("#recommendation-form");
const addMovieButton = document.querySelector("#add-movie");
const criteriaStatus = document.querySelector("#criteria-status");
const recommendations = document.querySelector("#recommendations");
const resultsContainer = document.querySelector("#recommendation-results");

// Each pair maps a criterion key sent to the model to its dropdown label.
const modelCriteria = [
    ["genres", "Genres"],
    ["keywords", "Keywords"],
    ["director", "Director"],
    ["cast", "Cast"],
    ["runtime", "Runtime"],
    ["popularity", "Popularity"],
    ["vote_average", "Rating"],
    ["era", "Era"],
    ["vote_count", "Vote Count"]
];

let movieNumber = 0;

// Fetch movies from a GET endpoint using query parameters and an optional abort signal.
// Returns an array of movies or throws for a failed request or unexpected response.
async function getMovies(path, params, signal) {
    const response = await fetch(`${API_BASE_URL}${path}?${params.toString()}`, { signal });
    if (!response.ok) throw new Error(`Movie request failed (${response.status}).`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Unexpected movie response.");
    return data;
}

// Wire a movie card to its own suggestion list. Wait for typing to pause, then
// show unique matching titles and ignore responses from superseded requests.
function connectAutocomplete(card) {
    const input = card.querySelector('[name="movie"]');
    const suggestions = card.querySelector("datalist");
    const status = card.querySelector(".movie-status");
    movieNumber += 1;
    suggestions.id = `movie-suggestions-${movieNumber}`;
    input.setAttribute("list", suggestions.id);
    let timer;
    let controller;
    let requestNumber = 0;

    input.addEventListener("input", () => {
        clearTimeout(timer);
        controller?.abort();
        const currentRequest = ++requestNumber;
        const query = input.value.trim();
        suggestions.replaceChildren();
        status.textContent = "";
        if (query.length < 2) return;
        timer = setTimeout(async () => {
            if (!card.isConnected) return;
            controller = new AbortController();
            try {
                const movies = await getMovies(
                    "/api/movies/autocomplete",
                    new URLSearchParams({ partial_title: query }),
                    controller.signal
                );
                if (currentRequest !== requestNumber || !card.isConnected) return;
                for (const title of [...new Set(movies.map(movie => movie.title))]) {
                    suggestions.appendChild(new Option(title, title));
                }
                if (!suggestions.children.length) status.textContent = "No matching titles found.";
            } catch (error) {
                if (error.name !== "AbortError" && currentRequest === requestNumber) {
                    status.textContent = "Movie suggestions unavailable.";
                }
            }
        }, 300);
    });
}

// Build and return a dropdown with the model criteria, help text, and a remove button.
function createCriterion() {
    const criterion = document.createElement("div");
    criterion.className = "criteria-item";
    const selector = document.createElement("select");
    selector.className = "criteria-type";
    selector.setAttribute("aria-label", "Model criterion");
    selector.add(new Option("Choose criterion", ""));
    for (const [value, label] of modelCriteria) selector.add(new Option(label, value));
    const help = document.createElement("small");
    help.className = "criteria-help-text";
    help.textContent = "Choose a quality for the model to prioritize.";
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-criterion";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => criterion.remove());
    criterion.append(selector, help, removeButton);
    return criterion;
}

// Append a new criterion to this card and focus its dropdown when Add Criterion is clicked.
function connectCriteriaButton(card) {
    const button = card.querySelector(".add-criterion");
    const grid = card.querySelector(".criteria-grid");
    button.addEventListener("click", () => {
        const criterion = createCriterion();
        grid.appendChild(criterion);
        criterion.querySelector("select").focus();
    });
}

// Clone the movie template, connect its controls, and insert it into the form.
// Pass false to leave focus where it is.
function addMovieCard(focus = true) {
    const card = rowTemplate.content.cloneNode(true).querySelector(".movie-card");
    connectAutocomplete(card);
    connectCriteriaButton(card);
    movieRows.appendChild(card);
    if (focus) card.querySelector('[name="movie"]').focus();
}

// Read each card into a { title, criteria } entry for the request. Return null
// after reporting a missing title, a count outside 1–5, or a duplicate criterion.
function collectPreferences() {
    const preferences = [];
    for (const card of movieRows.querySelectorAll(".movie-card")) {
        const titleInput = card.querySelector('[name="movie"]');
        const title = titleInput.value.trim();
        if (!title) {
            titleInput.reportValidity();
            return null;
        }
        const criteria = [...card.querySelectorAll(".criteria-type")]
            .map(select => select.value)
            .filter(Boolean);
        if (criteria.length < 1 || criteria.length > 5) {
            criteriaStatus.textContent = `Choose 1–5 criteria for ${title}.`;
            return null;
        }
        if (new Set(criteria).size !== criteria.length) {
            criteriaStatus.textContent = `Choose each criterion only once for ${title}.`;
            return null;
        }
        preferences.push({ title, criteria });
    }
    return preferences;
}

// Send the collected preferences as a JSON movies array and return the model's
// recommendation array. Throw an error the form can display if the request fails.
async function fetchModelRecommendations(preferences) {
    // The current backend exposes the model at /api/users/{user_id}/recommend.
    // The backend currently does not use this path parameter, so 0 is used
    // until authenticated user IDs are wired into the frontend.
    const response = await fetch(`${API_BASE_URL}/api/users/0/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movies: preferences })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || `Model request failed (${response.status}).`);
    if (!Array.isArray(data)) throw new Error("The model returned an unexpected response.");
    return data;
}

// Read saved movies from browser storage shared with the Favorites page.
// Return an empty list if the key is absent or the JSON cannot be read.
function getFavorites() {
    try {
        return JSON.parse(localStorage.getItem("movieMatchFavorites") || "[]");
    } catch {
        return [];
    }
}

// Save a recommendation to browser storage if its movie ID is new.
function saveFavorite(movie) {
    const favorites = getFavorites();
    if (!favorites.some(item => item.id === movie.id)) {
        localStorage.setItem("movieMatchFavorites", JSON.stringify([...favorites, movie]));
    }
}

// Replace the displayed results with cards for the returned movies. Update the
// status and let users save individual movies to Favorites.
function displayRecommendations(movies) {
    criteriaStatus.textContent = movies.length
        ? `Found ${movies.length} model recommendations.`
        : "The model found no matches. Try another movie or criteria.";
    recommendations.hidden = movies.length === 0;
    resultsContainer.replaceChildren();
    for (const movie of movies) {
        const card = document.createElement("article");
        card.className = "recommendation-card";
        if (movie.poster_path) {
            const poster = document.createElement("img");
            poster.className = "recommendation-poster";
            poster.src = movie.poster_path.startsWith("http")
                ? movie.poster_path
                : `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
            poster.alt = `${movie.title} poster`;
            card.appendChild(poster);
        }
        const info = document.createElement("div");
        info.className = "recommendation-info";
        const heading = document.createElement("h3");
        heading.textContent = movie.title;
        const details = document.createElement("p");
        details.textContent = `Released: ${movie.release_date || "Unknown"} · Match: ${movie.score ?? "—"}`;
        const overview = document.createElement("p");
        overview.textContent = movie.overview || "No description available.";
        const favoriteButton = document.createElement("button");
        favoriteButton.type = "button";
        favoriteButton.textContent = getFavorites().some(item => item.id === movie.id)
            ? "Saved"
            : "Save favorite";
        favoriteButton.addEventListener("click", () => {
            saveFavorite(movie);
            favoriteButton.textContent = "Saved";
        });
        info.append(heading, details, overview, favoriteButton);
        card.appendChild(info);
        resultsContainer.appendChild(card);
    }
}

// Handle card additions and removals, keeping at least one card in the form.
addMovieButton.addEventListener("click", () => addMovieCard());
movieRows.addEventListener("click", event => {
    const button = event.target.closest(".remove-movie");
    if (!button) return;
    button.closest(".movie-card").remove();
    if (!movieRows.children.length) addMovieCard(false);
});

// Validate and submit the form. Disable its controls while the request runs,
// then show recommendations or an error and restore the controls.
recommendationForm.addEventListener("submit", async event => {
    event.preventDefault();
    const preferences = collectPreferences();
    if (!preferences) return;
    const controls = [...recommendationForm.querySelectorAll("input, select, button")];
    controls.forEach(control => control.disabled = true);
    criteriaStatus.textContent = "Asking the recommendation model...";
    recommendations.hidden = true;
    try {
        displayRecommendations(await fetchModelRecommendations(preferences));
    } catch (error) {
        criteriaStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to get recommendations.";
    } finally {
        controls.forEach(control => control.disabled = false);
    }
});

// Start with one movie card and leave page focus unchanged.
addMovieCard(false);
