"use strict";

// Main page setup. Cache the recommendation form, its template, and the output areas.
const API_BASE_URL = window.MOVIEMATCH_API_URL || "http://localhost:8000";
const FAVORITES_API_URL = `${API_BASE_URL}/api/users/me/favorites`;
const movieRows = document.querySelector("#movie-rows");
const rowTemplate = document.querySelector("#movie-row-template");
const recommendationForm = document.querySelector("#recommendation-form");
const addMovieButton = document.querySelector("#add-movie");
const criteriaStatus = document.querySelector("#criteria-status");
const recommendations = document.querySelector("#recommendations");
const resultsContainer = document.querySelector("#recommendation-results");
const favoriteSeedStatus = document.querySelector("#favorite-seed-status");
const favoriteSeedList = document.querySelector("#favorite-seed-list");
const favoriteCriteriaPanel = document.querySelector("#favorite-criteria-panel");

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
let savedFavoriteTitles = new Set();
let accountFavoriteMovies = [];

function authHeaders(headers = {}) {
    const token = sessionStorage.getItem("movieMatchToken");
    return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
}

function updateFavoriteButtons() {
    for (const button of resultsContainer.querySelectorAll(".save-favorite")) {
        const isSaved = savedFavoriteTitles.has(button.dataset.favoriteTitle.toLowerCase());
        button.textContent = isSaved ? "Saved" : "Save favorite";
        button.disabled = isSaved;
    }
}

function renderFavoriteSeeds() {
    favoriteSeedList.replaceChildren();
    favoriteCriteriaPanel.hidden = !accountFavoriteMovies.length;

    if (!sessionStorage.getItem("movieMatchToken")) {
        favoriteSeedStatus.textContent = "Log in to load your account favorites.";
        return;
    }
    if (!accountFavoriteMovies.length) {
        favoriteSeedStatus.textContent = "No saved favorites yet. Add movies on the Favorites page.";
        return;
    }

    favoriteSeedStatus.textContent =
        "Choose which saved movies to include. All are selected by default.";
    for (const movie of accountFavoriteMovies) {
        const label = document.createElement("label");
        label.className = "favorite-seed-choice";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.name = "favorite-seed";
        checkbox.value = movie.title;
        checkbox.checked = true;
        label.append(checkbox, document.createTextNode(movie.title));
        favoriteSeedList.appendChild(label);
    }
}

async function loadAccountFavorites() {
    savedFavoriteTitles = new Set();
    accountFavoriteMovies = [];
    const token = sessionStorage.getItem("movieMatchToken");
    if (!token) {
        renderFavoriteSeeds();
        updateFavoriteButtons();
        return;
    }

    favoriteSeedStatus.textContent = "Loading account favorites...";
    try {
        const response = await fetch(FAVORITES_API_URL, {
            headers: authHeaders()
        });
        if (!response.ok) throw new Error(`Favorites request failed (${response.status}).`);
        const favorites = await response.json();
        if (!Array.isArray(favorites)) throw new Error("The server returned an unexpected favorites response.");
        accountFavoriteMovies = favorites;
        savedFavoriteTitles = new Set(
            favorites.map(movie => movie.title.toLowerCase())
        );
        renderFavoriteSeeds();
        updateFavoriteButtons();
    } catch (error) {
        favoriteSeedStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to load account favorites.";
        criteriaStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to load account favorites.";
        favoriteCriteriaPanel.hidden = true;
        favoriteSeedList.replaceChildren();
        console.error("Could not load account favorites:", error);
    }
}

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
        const criteria = [...card.querySelectorAll(".criteria-type")]
            .map(select => select.value)
            .filter(Boolean);
        if (!title) {
            if (!criteria.length) continue;
            criteriaStatus.textContent = "Enter a title for the movie with selected qualities.";
            titleInput.focus();
            return null;
        }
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

function collectFavoritePreferences() {
    const selectedFavorites = [...favoriteSeedList.querySelectorAll('input[name="favorite-seed"]:checked')];
    if (!selectedFavorites.length) return [];

    const criteria = [...favoriteCriteriaPanel.querySelectorAll('input[name="favorite-criteria"]:checked')]
        .map(input => input.value);
    if (criteria.length < 1 || criteria.length > 5) {
        criteriaStatus.textContent = "Choose 1–5 qualities for your saved favorites.";
        return null;
    }
    return selectedFavorites.map(input => ({
        title: input.value,
        criteria
    }));
}

// Send the collected preferences as a JSON movies array and return the model's
// recommendation array. Throw an error the form can display if the request fails.
async function fetchModelRecommendations(preferences, favoritePreferences) {
    const payload = { movies: preferences };
    if (favoritePreferences.length) payload.favorites = favoritePreferences;
    const response = await fetch(`${API_BASE_URL}/api/recommendations`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || `Model request failed (${response.status}).`);
    if (!Array.isArray(data)) throw new Error("The model returned an unexpected response.");
    return data;
}

async function saveFavorite(movie, button) {
    if (!sessionStorage.getItem("movieMatchToken")) {
        criteriaStatus.textContent = "Log in to save favorites to your account.";
        return;
    }
    button.disabled = true;
    try {
        const response = await fetch(FAVORITES_API_URL, {
            method: "POST",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ title: movie.title })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.detail || `Could not save favorite (${response.status}).`);
        }
        savedFavoriteTitles.add(movie.title.toLowerCase());
        updateFavoriteButtons();
    } catch (error) {
        criteriaStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to save favorite.";
    } finally {
        button.disabled = false;
        updateFavoriteButtons();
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
        favoriteButton.className = "save-favorite";
        favoriteButton.dataset.favoriteTitle = movie.title;
        favoriteButton.textContent = savedFavoriteTitles.has(movie.title.toLowerCase())
            ? "Saved"
            : "Save favorite";
        favoriteButton.disabled = savedFavoriteTitles.has(movie.title.toLowerCase());
        favoriteButton.addEventListener("click", async () => {
            await saveFavorite(movie, favoriteButton);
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
    const favoritePreferences = collectFavoritePreferences();
    if (!favoritePreferences) return;
    if (!preferences.length && !favoritePreferences.length) {
        criteriaStatus.textContent = "Enter a movie or select at least one saved favorite.";
        return;
    }
    const controls = [...recommendationForm.querySelectorAll("input, select, button")];
    controls.forEach(control => control.disabled = true);
    criteriaStatus.textContent = "Asking the recommendation model...";
    recommendations.hidden = true;
    try {
        displayRecommendations(await fetchModelRecommendations(preferences, favoritePreferences));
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
window.addEventListener("movieMatchAuthChanged", loadAccountFavorites);
loadAccountFavorites();
