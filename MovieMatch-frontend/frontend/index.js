// ========================================
// 1. CONFIGURATION AND PAGE ELEMENTS
// ========================================

const API_BASE_URL = "http://localhost:8000";

const movieRows = document.querySelector("#movie-rows");
const rowTemplate = document.querySelector("#movie-row-template");
const recommendationForm = document.querySelector("#recommendation-form");
const addMovieButton = document.querySelector("#add-movie");
const criteriaStatus = document.querySelector("#criteria-status");
const recommendations = document.querySelector("#recommendations");
const resultsContainer = document.querySelector("#recommendation-results");

// Genre IDs sent to the existing backend.
const genres = [
    [28, "Action"],
    [12, "Adventure"],
    [16, "Animation"],
    [35, "Comedy"],
    [80, "Crime"],
    [99, "Documentary"],
    [18, "Drama"],
    [10751, "Family"],
    [14, "Fantasy"],
    [36, "History"],
    [27, "Horror"],
    [10402, "Music"],
    [9648, "Mystery"],
    [10749, "Romance"],
    [878, "Science Fiction"],
    [10770, "TV Movie"],
    [53, "Thriller"],
    [10752, "War"],
    [37, "Western"]
];

let rowNumber = 0;


// ========================================
// 2. SHARED API REQUEST FUNCTION
// ========================================

async function getMovies(path, params, signal) {
    const response = await fetch(
        `${API_BASE_URL}${path}?${params.toString()}`,
        { signal }
    );

    if (!response.ok) {
        throw new Error(`Movie request failed (${response.status}).`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error("The API returned an unexpected movie response.");
    }

    return data;
}


// ========================================
// 3. MOVIE AUTOCOMPLETE FOR EACH ROW
// ========================================

function connectAutocomplete(row) {
    const input = row.querySelector('[name="movie"]');
    const suggestions = row.querySelector("datalist");
    const status = row.querySelector(".movie-status");

    rowNumber += 1;
    suggestions.id = `movie-suggestions-${rowNumber}`;
    input.setAttribute("list", suggestions.id);

    let timer;
    let controller;
    let requestNumber = 0;

    input.addEventListener("input", () => {
        clearTimeout(timer);
        controller?.abort();

        requestNumber += 1;
        const currentRequest = requestNumber;
        const query = input.value.trim();

        suggestions.replaceChildren();
        status.textContent = "";

        if (query.length < 2) {
            return;
        }

        // Delay requests until the user pauses typing.
        timer = setTimeout(async () => {
            if (!row.isConnected) {
                return;
            }

            controller = new AbortController();

            try {
                const params = new URLSearchParams({
                    partial_title: query
                });

                const movies = await getMovies(
                    "/api/movies/autocomplete",
                    params,
                    controller.signal
                );

                // Discard outdated responses.
                if (currentRequest !== requestNumber || !row.isConnected) {
                    return;
                }

                const titles = [...new Set(
                    movies.map(movie => movie.title)
                )];

                for (const title of titles) {
                    suggestions.appendChild(new Option(title, title));
                }

                if (titles.length === 0) {
                    status.textContent = "No matching titles found.";
                }
            } catch (error) {
                if (error.name !== "AbortError" &&
                    currentRequest === requestNumber &&
                    row.isConnected) {
                    status.textContent = "Movie suggestions unavailable.";
                }
            }
        }, 300);
    });
}


// ========================================
// 4. CRITERIA SELECTORS AND VALUE INPUTS
// ========================================

function createCriteriaCell(number) {
    const cell = document.createElement("td");
    cell.className = "criteria-cell";

    const selector = document.createElement("select");
    selector.className = "criteria-type";
    selector.setAttribute("aria-label", `Criteria ${number} type`);

    const supportedOptions = [
        ["", "Choose criteria"],
        ["genre", "Genre"],
        ["release_year", "Release Year"],
        ["min_popularity", "Minimum Popularity"]
    ];

    for (const [value, label] of supportedOptions) {
        selector.add(new Option(label, value));
    }

    // These require additional backend filters or model support.
    for (const label of ["Actor", "Rating", "Runtime", "Other"]) {
        const option = new Option(`${label} — coming soon`, label);
        option.disabled = true;
        selector.add(option);
    }

    const valueContainer = document.createElement("div");
    valueContainer.className = "criteria-value-container";

    selector.addEventListener("change", () => {
        valueContainer.replaceChildren();

        if (!selector.value) {
            return;
        }

        const control = createValueControl(selector.value);
        control.className = "criteria-value";
        control.required = true;
        control.setAttribute(
            "aria-label",
            `Criteria ${number}: ${selector.selectedOptions[0].textContent}`
        );

        valueContainer.appendChild(control);
    });

    cell.append(selector, valueContainer);
    return cell;
}

function createValueControl(type) {
    if (type === "genre") {
        const select = document.createElement("select");
        select.add(new Option("Select genre", ""));

        for (const [id, name] of genres) {
            select.add(new Option(name, String(id)));
        }

        return select;
    }

    const input = document.createElement("input");
    input.type = "number";

    if (type === "release_year") {
        input.placeholder = "Example: 2005";
        input.min = "1800";
        input.max = "9999";
        input.step = "1";
    } else {
        input.placeholder = "Minimum score";
        input.min = "0";
        input.step = "any";
    }

    return input;
}


// ========================================
// 5. ADD AND REMOVE ROWS
// ========================================

function addMovieRow(moveFocus = true) {
    const fragment = rowTemplate.content.cloneNode(true);
    const row = fragment.querySelector("tr");
    const actionsCell = row.querySelector(".row-actions");

    for (let number = 1; number <= 5; number++) {
        row.insertBefore(createCriteriaCell(number), actionsCell);
    }

    movieRows.appendChild(fragment);
    connectAutocomplete(row);

    if (moveFocus) {
        row.querySelector('[name="movie"]').focus();
    }
}

addMovieButton.addEventListener("click", () => addMovieRow());

movieRows.addEventListener("click", event => {
    const button = event.target.closest(".remove-movie");

    if (!button) {
        return;
    }

    button.closest("tr").remove();

    if (movieRows.children.length === 0) {
        addMovieRow();
    } else {
        addMovieButton.focus();
    }
});

addMovieRow(false);


// ========================================
// 6. COLLECT THE CHART'S VALUES
// ========================================

function collectPreferences() {
    const preferences = [];

    for (const row of movieRows.querySelectorAll("tr")) {
        const titleInput = row.querySelector('[name="movie"]');
        const title = titleInput.value.trim();

        if (!title) {
            titleInput.value = "";
            titleInput.reportValidity();
            return null;
        }

        const criteria = [];

        for (const cell of row.querySelectorAll(".criteria-cell")) {
            const type = cell.querySelector(".criteria-type").value;

            if (type) {
                criteria.push({
                    type,
                    value: Number(cell.querySelector(".criteria-value").value)
                });
            }
        }

        preferences.push({ title, criteria });
    }

    return preferences;
}


// ========================================
// 7. LOOK UP THE MOVIE AND SEARCH FOR MATCHES
// ========================================

async function fetchSimilarMovies(preference) {
    // Look up the user's movie using the existing title-search endpoint.
    const lookupParams = new URLSearchParams({
        title: preference.title,
        limit: "100"
    });

    const matches = await getMovies(
        "/api/movies/search",
        lookupParams
    );

    const exactMatches = matches.filter(movie =>
        movie.title.toLowerCase() === preference.title.toLowerCase()
    );

    if (exactMatches.length === 0) {
        throw new Error(`Movie not found: ${preference.title}`);
    }

    // The current autocomplete returns titles only, so duplicate titles
    // cannot yet be distinguished reliably by movie ID.
    if (exactMatches.length > 1) {
        throw new Error(
            `Multiple movies are titled "${preference.title}". ` +
            "Choose another title until movie-year selection is added."
        );
    }

    const sourceMovie = exactMatches[0];
    const params = new URLSearchParams({ limit: "10" });

    // Preserve the original index.js behavior when no criteria are chosen.
    if (preference.criteria.length === 0) {
        for (const genreId of sourceMovie.genre_ids || []) {
            params.append("genres", String(genreId));
        }

        const year = Number(
            String(sourceMovie.release_date || "").slice(0, 4)
        );

        if (year > 0) {
            params.set("min_release_date", `${year - 5}0101`);
            params.set("max_release_date", `${year + 5}1231`);
        }
    } else {
        // Explicit criteria replace the automatic genre/year defaults.
        const years = preference.criteria
            .filter(item => item.type === "release_year")
            .map(item => item.value);

        const popularityScores = preference.criteria
            .filter(item => item.type === "min_popularity")
            .map(item => item.value);

        for (const criterion of preference.criteria) {
            if (criterion.type === "genre") {
                params.append("genres", String(criterion.value));
            }
        }

        // Multiple years define an inclusive release-year range.
        if (years.length > 0) {
            params.set("min_release_date", `${Math.min(...years)}0101`);
            params.set("max_release_date", `${Math.max(...years)}1231`);
        }

        // Multiple minimums use the highest requested threshold.
        if (popularityScores.length > 0) {
            params.set("min_popularity", String(
                Math.max(...popularityScores)
            ));
        }
    }

    const movies = await getMovies("/api/movies/search", params);

    return {
        sourceId: sourceMovie.id,
        movies
    };
}


// ========================================
// 8. SUBMIT ALL ROWS AND DISPLAY RESULTS
// ========================================

recommendationForm.addEventListener("submit", async event => {
    event.preventDefault();

    const preferences = collectPreferences();

    if (!preferences) {
        return;
    }

    // Prevent edits while the current chart is being submitted.
    const controls = [...recommendationForm.querySelectorAll(
        "input, select, button"
    )];

    controls.forEach(control => control.disabled = true);
    criteriaStatus.textContent = "Finding matching movies...";
    recommendations.hidden = true;
    resultsContainer.replaceChildren();

    try {
        const batches = await Promise.all(
            preferences.map(fetchSimilarMovies)
        );

        const sourceIds = new Set(
            batches.map(batch => batch.sourceId)
        );

        const uniqueMovies = new Map();

        // Combine matches from all rows, removing duplicates and seed movies.
        for (const batch of batches) {
            for (const movie of batch.movies) {
                if (!sourceIds.has(movie.id)) {
                    uniqueMovies.set(movie.id, movie);
                }
            }
        }

        displaySimilarResults([...uniqueMovies.values()]);
    } catch (error) {
        criteriaStatus.textContent = error.message;
    } finally {
        controls.forEach(control => control.disabled = false);
    }
});

function displaySimilarResults(movies) {
    criteriaStatus.textContent = movies.length
        ? `Found ${movies.length} matching movies.`
        : "No matches found. Try different criteria.";

    recommendations.hidden = movies.length === 0;

    for (const movie of movies) {
        const card = document.createElement("article");
        card.className = "recommendation-card";

        const heading = document.createElement("h3");
        heading.textContent = movie.title;

        const date = document.createElement("p");
        date.textContent = `Released: ${movie.release_date || "Unknown"}`;

        const overview = document.createElement("p");
        overview.textContent = movie.overview || "No description available.";

        card.append(heading, date, overview);
        resultsContainer.appendChild(card);
    }
}