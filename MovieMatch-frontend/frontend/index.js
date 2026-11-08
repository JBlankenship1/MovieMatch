//Any portion of the website using this will now only make calls every 300ms to prevent needless calling
function debounce(func, timeout=300){
    let timer;

    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => { func.apply(this, args); }, timeout);
    };
}

const searchInput = document.getElementById('similar-movie-search');
const resultsContainer = document.getElementById('similar-search-results');

//Autocompletes movie names that user is currently typing
async function fetchMovies(query) {
    // If the user clears the search bar, hide the dropdown and stop
    if (!query.trim()) {
        resultsContainer.style.display = 'none';
        resultsContainer.innerHTML = '';
        return;
    }

    try {
        const response = await fetch(`http://localhost:8000/api/movies/autocomplete?partial_title=${encodeURIComponent(query)}`);
            
        if (!response.ok) throw new Error('Network response was not ok');
            
        const movies = await response.json();
        displayResults(movies);
        } catch (error) {
            console.error('Error fetching movies:', error);
        }
}

//Display results under text input
function displayResults(movies) {
    resultsContainer.innerHTML = ''; // Clear previous results
        
    if (movies.length === 0) {
        resultsContainer.innerHTML = '<div>No matches found</div>';
    } else {
        //Every movie becomes clickable to autocomplete text box
        movies.forEach(movie => {
            const item = document.createElement('div');
    
            item.textContent = movie.title; 
                
                //Add hover effect
                item.addEventListener('mouseover', () => item.style.backgroundColor = '#f5f5f5');
                item.addEventListener('mouseout', () => item.style.backgroundColor = 'transparent');

                //Handle the user clicking a specific movie
                item.addEventListener('click', () => {
                    searchInput.value = movie.title; // Fill the input bar
                    resultsContainer.style.display = 'none'; // Hide the dropdown
                });
                
                resultsContainer.appendChild(item);
            });
        }
        
        //Show the dropdown once stuff is there
        resultsContainer.style.display = 'block';
    }

    //Debounce puts a delay between calls for needless recalling
    searchInput.addEventListener('input', debounce((e) => fetchMovies(e.target.value), 300));
    
    //Close the dropdown if the user clicks anywhere else on the page
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !resultsContainer.contains(e.target)) {
            resultsContainer.style.display = 'none';
        }
});

//Gets information about the given movie and searches for similar movies
async function fetchSimilarMovies(movieTitle) {
    try {
        const response = await fetch(`http://localhost:8000/api/movies/search?title=${encodeURIComponent(movieTitle)}`);

        if (!response.ok) throw new Error('Network response was not ok');

        //Get movie data array and extract the singular movie
        const search_results = await response.json();
        if (search_results.length === 0) {
            console.log("No movie found with that title.");
            return;
        }
        const movie_data = search_results[0];

        //And get its parts
        const release_date = movie_data.release_date;
        const language = movie_data.original_language;
        const isAdult = movie_data.adult;
        const genres = movie_data.genre_ids;

        //Calculate our date parametersas only within +- 5 years
        let minDateParam = '';
        let maxDateParam = '';
        if (release_date) {
            const releaseYear = new Date(release_date).getFullYear();
            minDateParam = `${releaseYear - 5}0101`;
            maxDateParam = `${releaseYear + 5}1231`;
        }

        //Construct the URL query parameters
        const params = new URLSearchParams({
            limit: 10
        });

        if (minDateParam) {
            params.append('min_release_date', minDateParam);
            params.append('max_release_date', maxDateParam);
        }

        //Append the list of integers
        if (genres && Array.isArray(genres)) {
            genres.forEach(id => params.append('genres', id));
        }

        //Fetch the similar movies
        const fullUrl = `http://localhost:8000/api/movies/search?${params.toString()}`;
        console.log("Fetching similar movies with URL:", fullUrl);
        
        const second_response = await fetch(fullUrl);
        
        if (!second_response.ok) throw new Error('Second network response was not ok');
        
        const similar_movies = await second_response.json();
        
        //Display results
        displaySimilarResults(similar_movies);

    } catch (error) {
        console.error('Error fetching similar movies:', error);
    }
}

function displaySimilarResults(movies) {
    const resultsContainer = document.getElementById('similar-search-results');
    resultsContainer.innerHTML = ''; 

    if (!movies || movies.length === 0) {
        resultsContainer.innerHTML = '<div>No similar movies found</div>';
        resultsContainer.style.display = 'block';
        return;
    }

    movies.forEach(movie => {
        const item = document.createElement('div');
        item.textContent = movie.title;
        resultsContainer.appendChild(item);
    });
    resultsContainer.style.display = 'block';
}

//Wait for the fetchSimilarMovies button to happen
document.getElementById('similar-movie-button').addEventListener('click', () => {
    const currentTitle = document.getElementById('similar-movie-search').value;
    
    if (currentTitle.trim()) {
        console.log(`Starting similarity search for: ${currentTitle}`);
        fetchSimilarMovies(currentTitle);
    } else {
        alert("Please select or type a movie title first.");
    }
});