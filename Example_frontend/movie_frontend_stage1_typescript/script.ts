
/*
Stage 1 TypeScript Assignment
*/

// TODO 1:
// Create an interface named Movie with:
// title: string
// releaseYear: number
// poster: string
// description: string
// genres: string[]
// actors: string[]
// rating: number
interface Movie {
    title: string;
    releaseYear: number;
    poster: string;
    description: string;
    genres: string[];
    actors: string[];
    rating: number;
}

// TODO 2:
// Give this object the type Movie.

const movie: Movie = {
    title: "The Martian",
    releaseYear: 2015,
    poster: "https://image.tmdb.org/t/p/original/5BHuvQ6p9kfc091Z8RiFNhCwL4b.jpg",
    description: "An astronaut stranded on Mars must survive while NASA works to bring him home.",
    genres: ["Science Fiction", "Adventure", "Drama"],
    actors: ["Matt Damon", "Jessica Chastain", "Chiwetel Ejiofor"],
    rating: 8.0
};


// TODO 3:
// Find the element with id "movie-container"
// and store it in const container.
const container = document.getElementById("movie-container");


// TODO 4:
// Check that container exists.
//
// Inside that check, set container.innerHTML
// to a template literal containing:
//
// <div class="movie-card">
//
// Display:
// - poster
// - title
// - release year
// - description
// - genres
// - actors
// - rating
//
// Use movie.<field> for every value.
// Use .join(", ") for genres and actors.
if(container){
    container.innerHTML = `
    <div class="movie-card">
        <img src="${movie.poster}" alt="${movie.title} poster">
        <h2>${movie.title}</h2>
        <p>${movie.releaseYear}</p>
        <p>${movie.description}</p>
        <p>${movie.genres.join(", ")}</p>
        <p>${movie.actors.join(", ")}</p>
        <p>${movie.rating}</p>
    </div>
    `;
}