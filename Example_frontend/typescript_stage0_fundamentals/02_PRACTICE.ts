/*
TypeScript Stage 0 — Practice Assignment

Complete each TODO yourself.

Compile:
    tsc 02_PRACTICE.ts

Run:
    node 02_PRACTICE.js
*/

// PART 1 — VARIABLES AND TYPES

// TODO 1:
// Create a const named movieTitle.
// Type: string
// Value: "Interstellar"
const movieTitle: string = "Interstellar";


// TODO 2:
// Create a const named releaseYear.
// Type: number
// Value: 2014
const releaseYear: number = 2014;


// TODO 3:
// Create a const named watched.
// Type: boolean
// Value: true
const watched: boolean = true;

// PART 2 — ARRAYS

// TODO 4:
// Create a string[] named genres containing:
// "Science Fiction", "Drama", "Adventure"
let genres: string[] = ["Science Fiction", "Drama", "Adventure"];

// TODO 5:
// Print the first genre with console.log().
console.log(genres[0]);

// TODO 6:
// Print all genres as one comma-separated string using .join(", ").
console.log(genres.join(","));

// PART 3 — INTERFACES AND OBJECTS

// TODO 7:
// Create an interface named Movie with:
// title: string
// year: number
// rating: number
// genres: string[]
interface Movie{
    title: string;
    year: number;
    rating: number
    genres: string[];
}

// TODO 8:
// Create a const named movie of type Movie using:
// title: "The Martian"
// year: 2015
// rating: 8.0
// genres: ["Science Fiction", "Adventure", "Drama"]
const movie = {
    title: "The Martian",
    year: 2015,
    rating: 8.0,
    genres: ["Science Fiction", "Adventure", "Drama"]
}


// TODO 9:
// Print only the movie title.
console.log(movie.title);

// TODO 10:
// Print the movie's rating.
console.log(movie.rating);

// PART 4 — FUNCTIONS

// TODO 11:
// Write a function named printMovieTitle.
// Parameter: movie: Movie
// Return type: void
// It should print the movie's title.
function printMovieTitle(title: string){
    console.log(title);
}


// TODO 12:
// Call printMovieTitle(movie).
printMovieTitle(movie.title);


// TODO 13:
// Write a function named isHighlyRated.
// Parameter: movie: Movie
// Return type: boolean
// Return true if rating >= 8, otherwise false.
function isHighlyRated(movie: Movie){
    if(movie.rating >= 8)
        return true;
    else
        false;
}

// TODO 14:
// Print the result of isHighlyRated(movie).
console.log(isHighlyRated(movie));


// PART 5 — ARRAY OF OBJECTS

// TODO 15:
// Create a Movie[] named movies containing:
//
// Alien, 1979, 8.5, ["Horror", "Science Fiction"]
// Arrival, 2016, 7.9, ["Drama", "Science Fiction"]
// The Matrix, 1999, 8.7, ["Action", "Science Fiction"]
const moveis: Movie[] = [
    {title: "Alian", year: 1979, rating: 8.5, genres: ["Horror", "Science Fiction"]},
    {title: "Arrival", year: 2016, rating: 7.9, genres: ["Drama", "Science Fiction"]},
    {title: "The Matrix", year: 1999, rating: 8.7, genres: ["Action", "Science Fiction"]},
]



// TODO 16:
// Use a for...of loop to print the title of every movie.
for(const movie of moveis){
    console.log(printMovieTitle(movie.title));
}


// TODO 17:
// Use a for...of loop.
// If a movie rating is >= 8, print:
// <title> is highly rated
for(const movie of moveis){
    console.log(isHighlyRated(movie))
}


// PART 6 — YOUR OWN OBJECT

// TODO 18:
// Create one Movie object for any movie you choose.
// Do not reuse one of the movies above.
const mymovie: Movie = {
    title: "Harry Potter and the sourcers stone",
    year: 2001,
    rating: 7.7,
    genres: ["Fantasy", "Adventure"]
}

// TODO 19:
// Print:
// <title> (<year>) - <rating>
// using a template literal.
console.log(`${mymovie.title} (${mymovie.year}) - ${mymovie.rating}`);