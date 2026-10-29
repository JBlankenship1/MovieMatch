interface Movie {
    title: string;
    releaseYear: number;
    poster: string;
    description: string;
    genres: string[];
    actors: string[];
    rating: number;
}

const movies: Movie[] = [
    {
        title: "Orbit Lost",
        releaseYear: 2018,
        poster: "assets/orbit-lost.svg",
        description: "A damaged research ship must find a path home before its power reserves fail.",
        genres: ["Science Fiction", "Adventure"],
        actors: ["Maya Reed", "Jon Bell", "Tara Quinn"],
        rating: 8.1
    },
    {
        title: "Midnight Platform",
        releaseYear: 2020,
        poster: "assets/midnight-platform.svg",
        description: "A commuter discovers that the final train each night stops at a station that should not exist.",
        genres: ["Mystery", "Thriller"],
        actors: ["Elena Park", "Marcus Vale"],
        rating: 7.8
    },
    {
        title: "Red Valley",
        releaseYear: 2016,
        poster: "assets/red-valley.svg",
        description: "Two siblings return to their hometown and uncover a decades-old secret buried beneath an abandoned mine.",
        genres: ["Drama", "Mystery"],
        actors: ["Nora Hale", "Evan Cole", "Priya Shah"],
        rating: 8.4
    },
    {
        title: "Second Sunrise",
        releaseYear: 2023,
        poster: "assets/second-sunrise.svg",
        description: "Scientists race to understand a strange atmospheric event that causes the sun to rise twice each morning.",
        genres: ["Science Fiction", "Drama"],
        actors: ["Caleb Stone", "Iris Chen"],
        rating: 8.0
    },
    {
        title: "Paper Kingdom",
        releaseYear: 2019,
        poster: "assets/paper-kingdom.svg",
        description: "A struggling illustrator finds that characters from her unfinished graphic novel have begun appearing in the real world.",
        genres: ["Fantasy", "Comedy", "Drama"],
        actors: ["Lena Brooks", "Owen Price", "Samir Khan"],
        rating: 7.6
    }
];

// TODO 1:
// Write:
// function movieCardHTML(movie: Movie): string
//
// Return ONE complete movie-card HTML string.
// Display:
// - poster
// - title
// - release year
// - description
// - genres joined with ", "
// - actors joined with ", "
// - rating
function movieCardHTML(movie: Movie):
string{
    return `
    <div class="movie-card">
        <img src="${movie.poster}" alt="${movie.title}" poster">
        <h2>${movie.releaseYear}</h2>
        <p>${movie.description}</p>
        <p>${movie.genres.join(", ")}</p>
        <p>${movie.actors.join(", ")}</p>
        <p>${movie.rating}</p>
    </div>
    `;
}


// TODO 2:
// Write:
// function renderMovies(movies: Movie[]): void
//
// Requirements:
// 1. Find #movie-container.
// 2. If it does not exist, return.
// 3. If movies.length === 0, show "No movies found." and return.
// 4. Create an empty string named html.
// 5. Use a for...of loop.
// 6. Add movieCardHTML(movie) to html on each iteration.
// 7. After the loop, assign html to container.innerHTML.
function renderMovies(movies: Movie[]):
void{
    const container = document.getElementById("movie-container");
    
    if(!container){
        return;
    }
    
    if(movies.length === 0){
        container.innerHTML = "No movies found.";
    }

    let html = "";

    for(const movie of movies){
        html += movieCardHTML(movie);
    }
    
    container.innerHTML = html;
}


// TODO 3:
// Call renderMovies(movies).
renderMovies(movies);
