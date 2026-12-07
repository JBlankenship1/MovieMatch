"use strict";

const API_BASE_URL = window.MOVIEMATCH_API_URL || "http://localhost:8000";
const FAVORITES_API_URL = `${API_BASE_URL}/api/users/me/favorites`;
const favoritesList = document.querySelector("#favorites-list");
const favoritesStatus = document.querySelector("#favorites-status");
const movieSearchForm = document.querySelector("#movie-search-form");
const movieSearchInput = document.querySelector("#movie-search-input");
const movieSearchButton = document.querySelector("#movie-search-button");
const movieSearchStatus = document.querySelector("#movie-search-status");
const movieSearchResults = document.querySelector("#movie-search-results");

let savedFavoriteTitles = new Set();

function authHeaders(headers = {}) {
    const token = sessionStorage.getItem("movieMatchToken");
    return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
}

function updateSearchAddButtons() {
    const isSignedIn = Boolean(sessionStorage.getItem("movieMatchToken"));
    for (const button of movieSearchResults.querySelectorAll(".add-favorite")) {
        const isSaved = savedFavoriteTitles.has(button.dataset.favoriteTitle.toLowerCase());
        button.textContent = isSaved
            ? "Saved"
            : isSignedIn
                ? "Add to favorites"
                : "Log in to add";
        button.disabled = isSaved;
    }
}

function renderSearchResults(movies) {
    movieSearchResults.replaceChildren();
    movieSearchStatus.textContent = movies.length
        ? `Found ${movies.length} movie${movies.length === 1 ? "" : "s"}.`
        : "No movies found. Try another title.";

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
        const title = document.createElement("h2");
        title.textContent = movie.title;
        const details = document.createElement("p");
        details.textContent = `Released: ${movie.release_date || "Unknown"}`;
        const overview = document.createElement("p");
        overview.textContent = movie.overview || "No description available.";
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "add-favorite";
        addButton.dataset.favoriteTitle = movie.title;
        addButton.addEventListener("click", () => addFavorite(movie, addButton));
        info.append(title, details, overview, addButton);
        card.appendChild(info);
        movieSearchResults.appendChild(card);
    }
    updateSearchAddButtons();
}

async function searchMovies(event) {
    event.preventDefault();
    const query = movieSearchInput.value.trim();
    if (query.length < 2) {
        movieSearchInput.reportValidity();
        return;
    }

    movieSearchButton.disabled = true;
    movieSearchStatus.textContent = "Searching movies...";
    movieSearchResults.replaceChildren();
    try {
        const params = new URLSearchParams({
            title: `%${query}%`,
            limit: "10"
        });
        const response = await fetch(`${API_BASE_URL}/api/movies/search?${params}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.detail || `Movie search failed (${response.status}).`);
        }
        if (!Array.isArray(data)) throw new Error("The server returned an unexpected movie-search response.");
        renderSearchResults(data);
    } catch (error) {
        movieSearchStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to search movies.";
        console.error("Movie search failed:", error);
    } finally {
        movieSearchButton.disabled = false;
    }
}

async function addFavorite(movie, button) {
    if (!sessionStorage.getItem("movieMatchToken")) {
        movieSearchStatus.textContent = "Log in to add movies to your account favorites.";
        return;
    }

    button.disabled = true;
    movieSearchStatus.textContent = `Adding ${movie.title} to favorites...`;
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
        updateSearchAddButtons();
        movieSearchStatus.textContent = `${movie.title} added to your favorites.`;
        await loadFavorites();
    } catch (error) {
        movieSearchStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to add this movie to favorites.";
        console.error("Could not save favorite:", error);
    } finally {
        button.disabled = savedFavoriteTitles.has(movie.title.toLowerCase());
    }
}

function renderFavorites(favorites) {
    favoritesList.replaceChildren();
    savedFavoriteTitles = new Set(
        favorites.map(movie => movie.title.toLowerCase())
    );
    updateSearchAddButtons();
    favoritesStatus.textContent = favorites.length
        ? `${favorites.length} saved movie${favorites.length === 1 ? "" : "s"}.`
        : "You have not saved any movies yet. Search above or get recommendations from the main page to add some.";

    for (const movie of favorites) {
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
        const title = document.createElement("h2");
        title.textContent = movie.title;
        const details = document.createElement("p");
        details.textContent = `Released: ${movie.release_date || "Unknown"}`;
        const overview = document.createElement("p");
        overview.textContent = movie.overview || "No description available.";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Remove favorite";
        remove.addEventListener("click", async () => {
            remove.disabled = true;
            favoritesStatus.textContent = `Removing ${movie.title}...`;
            try {
                const response = await fetch(
                    FAVORITES_API_URL,
                    {
                        method: "DELETE",
                        headers: authHeaders({ "Content-Type": "application/json" }),
                        body: JSON.stringify({ title: movie.title })
                    }
                );
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(data.detail || `Could not remove favorite (${response.status}).`);
                }
                await loadFavorites();
            } catch (error) {
                favoritesStatus.textContent = error instanceof Error
                    ? error.message
                    : "Unable to remove favorite.";
                remove.disabled = false;
            }
        });
        info.append(title, details, overview, remove);
        card.appendChild(info);
        favoritesList.appendChild(card);
    }
}

async function loadFavorites() {
    favoritesList.replaceChildren();
    if (!sessionStorage.getItem("movieMatchToken")) {
        savedFavoriteTitles = new Set();
        updateSearchAddButtons();
        favoritesStatus.textContent = "Log in to view the favorites saved to your account.";
        return;
    }

    favoritesStatus.textContent = "Loading your favorites...";
    try {
        const response = await fetch(FAVORITES_API_URL, { headers: authHeaders() });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.detail || `Favorites request failed (${response.status}).`);
        }
        if (!Array.isArray(data)) throw new Error("The server returned an unexpected favorites response.");
        renderFavorites(data);
    } catch (error) {
        favoritesStatus.textContent = error instanceof Error
            ? error.message
            : "Unable to load your favorites.";
        console.error("Could not load account favorites:", error);
    }
}

movieSearchForm.addEventListener("submit", searchMovies);
window.addEventListener("movieMatchAuthChanged", loadFavorites);
loadFavorites();
