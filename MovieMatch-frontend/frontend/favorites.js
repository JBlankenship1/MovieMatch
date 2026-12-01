"use strict";

// Favorites page output. One element holds the cards and the other reports the saved count or empty state.
const favoritesList = document.querySelector("#favorites-list");
const favoritesStatus = document.querySelector("#favorites-status");

// Read the saved movies from the same browser storage key used by the main page.
// Return an empty list if the key is absent or the JSON cannot be read.
function readFavorites() {
    try {
        return JSON.parse(localStorage.getItem("movieMatchFavorites") || "[]");
    } catch {
        return [];
    }
}

// Replace the saved list with the supplied array serialized as JSON.
function writeFavorites(favorites) {
    localStorage.setItem("movieMatchFavorites", JSON.stringify(favorites));
}

// Rebuild the saved movie cards from storage. Each remove button saves a list
// filtered by movie ID and redraws the page with the updated count.
function renderFavorites() {
    const favorites = readFavorites();
    favoritesList.replaceChildren();
    favoritesStatus.textContent = favorites.length
        ? `${favorites.length} saved movie${favorites.length === 1 ? "" : "s"}.`
        : "You have not saved any movies yet. Get recommendations from the main page to add some.";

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
        remove.addEventListener("click", () => {
            writeFavorites(readFavorites().filter(item => item.id !== movie.id));
            renderFavorites();
        });
        info.append(title, details, overview, remove);
        card.appendChild(info);
        favoritesList.appendChild(card);
    }
}

// Refresh when another tab changes browser storage, and render once on page load.
window.addEventListener("storage", renderFavorites);
renderFavorites();
