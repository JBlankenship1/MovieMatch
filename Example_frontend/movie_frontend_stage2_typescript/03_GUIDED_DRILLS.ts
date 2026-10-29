/*
Stage 2 Guided Drills

This file runs only in Node. It does not use HTML yet.
The purpose is to make sure arrays, loops, and functions make sense
before you use them to manipulate the browser.

Compile:
    tsc 03_GUIDED_DRILLS.ts

Run:
    node 03_GUIDED_DRILLS.js
*/

interface SimpleMovie {
    title: string;
    year: number;
    rating: number;
}

const movies: SimpleMovie[] = [
    { title: "Alien", year: 1979, rating: 8.5 },
    { title: "Arrival", year: 2016, rating: 7.9 },
    { title: "The Matrix", year: 1999, rating: 8.7 },
    { title: "Dune", year: 2021, rating: 8.0 }
];

// DRILL 1
// Print the title of the FIRST movie using an index.
console.log(movies[0].title);


// DRILL 2
// Print the rating of the THIRD movie using an index.
console.log(movies[2].rating);


// DRILL 3
// Use a for...of loop to print every movie title.
for(const movie of movies) {
    console.log(movie.title);
}


// DRILL 4
// Write a function:
// function movieLabel(movie: SimpleMovie): string
// Return text in this format:
// Alien (1979)
function movieLabel(movie: SimpleMovie):
string{
    return `${movie.title} (${movie.year})`;
}


// DRILL 5
// Loop over movies and print movieLabel(movie) for every item.
for(const movie of movies){
    console.log(movieLabel(movie));
}


// DRILL 6
// Write a function:
// function highlyRatedMovies(movies: SimpleMovie[]): number
// Return the number of movies with rating >= 8.
function highlyRatedMovies(movies: SimpleMovie[]):
number{
    let x: number = 0;
    for(const movie of movies){
        if(movie.rating >= 8){
            x++;
        }
    }
    return x;
}


// DRILL 7
// Print the value returned by highlyRatedMovies(movies).
console.log(highlyRatedMovies(movies));


// DRILL 8
// Create an empty SimpleMovie[] named emptyMovies.
// Print emptyMovies.length.
const emptyMovies: SimpleMovie[] = [];
console.log(emptyMovies.length);