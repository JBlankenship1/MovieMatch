// ========================================
// 1. CONFIGURATION AND PAGE ELEMENTS
// ========================================

const API_BASE_URL = "http://localhost:8000";

const movieRows =
    document.querySelector("#movie-rows");

const rowTemplate =
    document.querySelector("#movie-row-template");

const recommendationForm =
    document.querySelector("#recommendation-form");

const addMovieButton =
    document.querySelector("#add-movie");

const criteriaStatus =
    document.querySelector("#criteria-status");

const recommendations =
    document.querySelector("#recommendations");

const resultsContainer =
    document.querySelector("#recommendation-results");


// ========================================
// Genre IDs used by the backend
// ========================================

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

let movieNumber = 0;


// ========================================
// 2. SHARED API REQUEST FUNCTION
// ========================================

async function getMovies(
    path,
    params,
    signal
) {
    const response = await fetch(
        `${API_BASE_URL}${path}?${params.toString()}`,
        { signal }
    );

    if (!response.ok) {
        throw new Error(
            `Movie request failed (${response.status}).`
        );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error(
            "The API returned an unexpected movie response."
        );
    }

    return data;
}


// ========================================
// 3. MOVIE AUTOCOMPLETE
// ========================================

function connectAutocomplete(card) {
    const input =
        card.querySelector('[name="movie"]');

    const suggestions =
        card.querySelector("datalist");

    const status =
        card.querySelector(".movie-status");

    movieNumber += 1;

    suggestions.id =
        `movie-suggestions-${movieNumber}`;

    input.setAttribute(
        "list",
        suggestions.id
    );

    let timer;
    let controller;
    let requestNumber = 0;

    input.addEventListener(
        "input",
        () => {
            clearTimeout(timer);

            if (controller) {
                controller.abort();
            }

            requestNumber += 1;

            const currentRequest =
                requestNumber;

            const query =
                input.value.trim();

            suggestions.replaceChildren();
            status.textContent = "";

            if (query.length < 2) {
                return;
            }

            timer = setTimeout(
                async () => {

                    if (!card.isConnected) {
                        return;
                    }

                    controller =
                        new AbortController();

                    try {
                        const params =
                            new URLSearchParams({
                                partial_title: query
                            });

                        const movies =
                            await getMovies(
                                "/api/movies/autocomplete",
                                params,
                                controller.signal
                            );

                        if (
                            currentRequest !== requestNumber ||
                            !card.isConnected
                        ) {
                            return;
                        }

                        const titles =
                            [...new Set(
                                movies.map(
                                    movie => movie.title
                                )
                            )];

                        for (const title of titles) {
                            suggestions.appendChild(
                                new Option(
                                    title,
                                    title
                                )
                            );
                        }

                        if (
                            titles.length === 0
                        ) {
                            status.textContent =
                                "No matching titles found.";
                        }

                    } catch (error) {

                        if (
                            error.name !==
                                "AbortError" &&
                            currentRequest ===
                                requestNumber &&
                            card.isConnected
                        ) {
                            status.textContent =
                                "Movie suggestions unavailable.";
                        }
                    }

                },
                300
            );
        }
    );
}


// ========================================
// 4. CRITERIA CONTROLS
// ========================================

function createCriterion() {

    const criterion =
        document.createElement("div");

    criterion.className =
        "criteria-item";


    // ----------------------------------------
    // Criterion type selector
    // ----------------------------------------

    const selector =
        document.createElement("select");

    selector.className =
        "criteria-type";

    selector.setAttribute(
        "aria-label",
        "Criteria type"
    );


    const supportedOptions = [
        ["", "Choose criteria"],
        ["genre", "Genre"],
        ["release_year", "Release Year"],
        ["min_popularity", "Minimum Popularity"]
    ];


    for (
        const [value, label]
        of supportedOptions
    ) {
        selector.add(
            new Option(
                label,
                value
            )
        );
    }


    // ----------------------------------------
    // Future options
    // ----------------------------------------

    for (
        const label
        of [
            "Actor",
            "Rating",
            "Runtime",
            "Other"
        ]
    ) {
        const option =
            new Option(
                `${label} — coming soon`,
                label
            );

        option.disabled = true;

        selector.add(option);
    }


    // ----------------------------------------
    // Value area
    // ----------------------------------------

    const valueContainer =
        document.createElement("div");

    valueContainer.className =
        "criteria-value-container";


    // ----------------------------------------
    // Remove criterion button
    // ----------------------------------------

    const removeButton =
        document.createElement("button");

    removeButton.type =
        "button";

    removeButton.className =
        "remove-criterion";

    removeButton.textContent =
        "Remove";


    removeButton.addEventListener(
        "click",
        () => {
            criterion.remove();
        }
    );


    // ----------------------------------------
    // Change criterion type
    // ----------------------------------------

    selector.addEventListener(
        "change",
        () => {

            valueContainer.replaceChildren();

            if (!selector.value) {
                return;
            }

            const control =
                createValueControl(
                    selector.value
                );

            control.className =
                "criteria-value";

            control.required = true;

            control.setAttribute(
                "aria-label",
                selector
                    .selectedOptions[0]
                    .textContent
            );

            valueContainer.appendChild(
                control
            );
        }
    );


    criterion.append(
        selector,
        valueContainer,
        removeButton
    );

    return criterion;
}


// ========================================
// 5. CREATE VALUE INPUT FOR CRITERION
// ========================================

function createValueControl(type) {

    if (type === "genre") {

        const select =
            document.createElement(
                "select"
            );

        select.add(
            new Option(
                "Select genre",
                ""
            )
        );

        for (
            const [id, name]
            of genres
        ) {
            select.add(
                new Option(
                    name,
                    String(id)
                )
            );
        }

        return select;
    }


    const input =
        document.createElement(
            "input"
        );

    input.type = "number";


    if (
        type ===
        "release_year"
    ) {
        input.placeholder =
            "Example: 2005";

        input.min =
            "1800";

        input.max =
            "9999";

        input.step =
            "1";

    } else {

        input.placeholder =
            "Minimum score";

        input.min =
            "0";

        input.step =
            "any";
    }


    return input;
}


// ========================================
// 6. CONNECT CRITERIA BUTTON TO CARD
// ========================================

function connectCriteriaButton(card) {

    const addCriterionButton =
        card.querySelector(
            ".add-criterion"
        );

    const criteriaGrid =
        card.querySelector(
            ".criteria-grid"
        );


    addCriterionButton.addEventListener(
        "click",
        () => {

            const criterion =
                createCriterion();

            criteriaGrid.appendChild(
                criterion
            );

            const selector =
                criterion.querySelector(
                    ".criteria-type"
                );

            selector.focus();
        }
    );
}


// ========================================
// 7. ADD MOVIE CARD
// ========================================

function addMovieCard(
    moveFocus = true
) {

    const fragment =
        rowTemplate
            .content
            .cloneNode(true);

    const card =
        fragment.querySelector(
            ".movie-card"
        );


    connectAutocomplete(card);

    connectCriteriaButton(card);


    movieRows.appendChild(
        fragment
    );


    if (moveFocus) {
        card.querySelector(
            '[name="movie"]'
        ).focus();
    }
}


// ========================================
// 8. ADD / REMOVE MOVIES
// ========================================

addMovieButton.addEventListener(
    "click",
    () => {
        addMovieCard();
    }
);


movieRows.addEventListener(
    "click",
    event => {

        const button =
            event.target.closest(
                ".remove-movie"
            );

        if (!button) {
            return;
        }


        const card =
            button.closest(
                ".movie-card"
            );

        card.remove();


        if (
            movieRows.children
                .length === 0
        ) {
            addMovieCard();
        } else {
            addMovieButton.focus();
        }
    }
);


// Start with one movie card
addMovieCard(false);


// ========================================
// 9. COLLECT USER PREFERENCES
// ========================================

function collectPreferences() {

    const preferences = [];


    for (
        const card
        of movieRows.querySelectorAll(
            ".movie-card"
        )
    ) {

        const titleInput =
            card.querySelector(
                '[name="movie"]'
            );

        const title =
            titleInput
                .value
                .trim();


        if (!title) {

            titleInput.value =
                "";

            titleInput.reportValidity();

            return null;
        }


        const criteria = [];


        for (
            const item
            of card.querySelectorAll(
                ".criteria-item"
            )
        ) {

            const type =
                item.querySelector(
                    ".criteria-type"
                ).value;


            if (!type) {
                continue;
            }


            const valueControl =
                item.querySelector(
                    ".criteria-value"
                );


            if (
                !valueControl ||
                valueControl.value === ""
            ) {
                continue;
            }


            criteria.push({
                type,
                value:
                    Number(
                        valueControl.value
                    )
            });
        }


        preferences.push({
            title,
            criteria
        });
    }


    return preferences;
}


// ========================================
// 10. SEARCH FOR SIMILAR MOVIES
// ========================================

async function fetchSimilarMovies(
    preference
) {

    // ----------------------------------------
    // First locate the source movie
    // ----------------------------------------

    const lookupParams =
        new URLSearchParams({
            title:
                preference.title,

            limit:
                "100"
        });


    const matches =
        await getMovies(
            "/api/movies/search",
            lookupParams
        );


    const exactMatches =
        matches.filter(
            movie =>
                movie.title
                    .toLowerCase() ===
                preference.title
                    .toLowerCase()
        );


    if (
        exactMatches.length === 0
    ) {
        throw new Error(
            `Movie not found: ${preference.title}`
        );
    }


    // Duplicate titles currently cannot
    // be distinguished by autocomplete.
    if (
        exactMatches.length > 1
    ) {
        throw new Error(
            `Multiple movies are titled "${preference.title}". ` +
            "Choose another title until movie-year selection is added."
        );
    }


    const sourceMovie =
        exactMatches[0];


    const params =
        new URLSearchParams({
            limit: "10"
        });


    // ----------------------------------------
    // No explicit criteria
    // ----------------------------------------

    if (
        preference.criteria
            .length === 0
    ) {

        // Use source movie genres
        for (
            const genreId
            of sourceMovie.genre_ids || []
        ) {
            params.append(
                "genres",
                String(genreId)
            );
        }


        // Use +/- 5 years
        const year =
            Number(
                String(
                    sourceMovie
                        .release_date || ""
                ).slice(0, 4)
            );


        if (year > 0) {

            params.set(
                "min_release_date",
                `${year - 5}0101`
            );

            params.set(
                "max_release_date",
                `${year + 5}1231`
            );
        }

    } else {

        // ----------------------------------------
        // Explicit criteria
        // ----------------------------------------

        const years =
            preference.criteria
                .filter(
                    item =>
                        item.type ===
                        "release_year"
                )
                .map(
                    item =>
                        item.value
                );


        const popularityScores =
            preference.criteria
                .filter(
                    item =>
                        item.type ===
                        "min_popularity"
                )
                .map(
                    item =>
                        item.value
                );


        for (
            const criterion
            of preference.criteria
        ) {

            if (
                criterion.type ===
                "genre"
            ) {
                params.append(
                    "genres",
                    String(
                        criterion.value
                    )
                );
            }
        }


        // Multiple years become
        // a release-year range.
        if (
            years.length > 0
        ) {

            params.set(
                "min_release_date",
                `${Math.min(...years)}0101`
            );

            params.set(
                "max_release_date",
                `${Math.max(...years)}1231`
            );
        }


        // If multiple popularity
        // thresholds exist, use highest.
        if (
            popularityScores.length > 0
        ) {

            params.set(
                "min_popularity",
                String(
                    Math.max(
                        ...popularityScores
                    )
                )
            );
        }
    }


    const movies =
        await getMovies(
            "/api/movies/search",
            params
        );


    return {
        sourceId:
            sourceMovie.id,

        movies
    };
}


// ========================================
// 11. SUBMIT RECOMMENDATION FORM
// ========================================

recommendationForm.addEventListener(
    "submit",
    async event => {

        event.preventDefault();


        const preferences =
            collectPreferences();


        if (!preferences) {
            return;
        }


        // Disable controls while searching
        const controls =
            [
                ...recommendationForm
                    .querySelectorAll(
                        "input, select, button"
                    )
            ];


        controls.forEach(
            control =>
                control.disabled = true
        );


        criteriaStatus.textContent =
            "Finding matching movies...";


        recommendations.hidden =
            true;


        resultsContainer.replaceChildren();


        try {

            const batches =
                await Promise.all(
                    preferences.map(
                        fetchSimilarMovies
                    )
                );


            const sourceIds =
                new Set(
                    batches.map(
                        batch =>
                            batch.sourceId
                    )
                );


            const uniqueMovies =
                new Map();


            // Combine results while
            // removing duplicates and
            // original source movies.
            for (
                const batch
                of batches
            ) {

                for (
                    const movie
                    of batch.movies
                ) {

                    if (
                        !sourceIds.has(
                            movie.id
                        )
                    ) {
                        uniqueMovies.set(
                            movie.id,
                            movie
                        );
                    }
                }
            }


            displaySimilarResults(
                [
                    ...uniqueMovies.values()
                ]
            );

        } catch (error) {

            criteriaStatus.textContent =
                error instanceof Error
                    ? error.message
                    : "Unable to find recommendations.";

        } finally {

            controls.forEach(
                control =>
                    control.disabled =
                        false
            );
        }
    }
);


// ========================================
// 12. DISPLAY RECOMMENDATIONS
// ========================================

// ========================================
// 12. DISPLAY RECOMMENDATIONS
// ========================================

function displaySimilarResults(movies) {

    criteriaStatus.textContent =
        movies.length
            ? `Found ${movies.length} matching movies.`
            : "No matches found. Try different criteria.";


    recommendations.hidden =
        movies.length === 0;


    resultsContainer.replaceChildren();


    for (const movie of movies) {

        const card =
            document.createElement(
                "article"
            );

        card.className =
            "recommendation-card";


        // ========================================
        // Poster
        // ========================================

        if (movie.poster_path) {

            const poster =
                document.createElement(
                    "img"
                );

            poster.className =
                "recommendation-poster";


            // Supports both:
            // full TMDB URLs
            // and normal /poster/path.jpg values
            poster.src =
                movie.poster_path.startsWith("http")
                    ? movie.poster_path
                    : `https://image.tmdb.org/t/p/w500${movie.poster_path}`;


            poster.alt =
                `${movie.title} poster`;


            card.appendChild(
                poster
            );
        }


        // ========================================
        // Movie Information
        // ========================================

        const info =
            document.createElement(
                "div"
            );

        info.className =
            "recommendation-info";


        const heading =
            document.createElement(
                "h3"
            );

        heading.textContent =
            movie.title;


        const date =
            document.createElement(
                "p"
            );

        date.textContent =
            `Released: ${
                movie.release_date ||
                "Unknown"
            }`;


        const overview =
            document.createElement(
                "p"
            );

        overview.textContent =
            movie.overview ||
            "No description available.";


        info.append(
            heading,
            date,
            overview
        );


        card.appendChild(
            info
        );


        resultsContainer.appendChild(
            card
        );
    }
}