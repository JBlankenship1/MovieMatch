# TypeScript Stage 0 — Fundamentals

## Goal
Before using TypeScript in a webpage, get comfortable writing small TypeScript programs by yourself.

You should understand:
1. Variables
2. Basic types
3. Arrays
4. Objects
5. Interfaces
6. Functions
7. Conditionals
8. Loops
9. Arrays of objects
10. Basic type checking

You do not need HTML, CSS, the DOM, APIs, or fetch() yet.

## Variables

Use `const` when the variable will not be reassigned:

```tsls

const movieTitle = "Alien";
const year = 1979;
```

Use `let` when the value may change:

```ts
let score = 5;
score = 6;
```

## Basic types

```ts
const title: string = "Alien";
const year: number = 1979;
const watched: boolean = true;
```

TypeScript can often infer the type:

```ts
const title = "Alien";
```

This is wrong:

```ts
const year: number = "1979";
```

because `"1979"` is a string, not a number.

## Arrays

```ts
const genres: string[] = ["Drama", "Comedy", "Action"];
const ratings: number[] = [8, 7, 9];
```

Arrays start at index 0:

```ts
genres[0]
genres[1]
```

Useful operations:

```ts
genres.length
genres.push("Thriller")
genres.join(", ")
```

## Objects

```ts
const movie = {
    title: "Alien",
    year: 1979,
    rating: 8.5
};
```

Access fields with dot notation:

```ts
movie.title
movie.year
movie.rating
```

## Interfaces

An interface describes the required shape of an object:

```ts
interface Movie {
    title: string;
    year: number;
    rating: number;
}
```

Then:

```ts
const movie: Movie = {
    title: "Alien",
    year: 1979,
    rating: 8.5
};
```

TypeScript checks that the object matches the interface.

## Interfaces with arrays

```ts
interface Movie {
    title: string;
    genres: string[];
    actors: string[];
}
```

## Functions

```ts
function printMovie(title: string): void {
    console.log(title);
}
```

A function that returns a value:

```ts
function double(value: number): number {
    return value * 2;
}
```

## Functions with objects

```ts
interface Movie {
    title: string;
    rating: number;
}

function printRating(movie: Movie): void {
    console.log(`${movie.title}: ${movie.rating}`);
}
```

## Conditionals

```ts
if (movie.rating >= 8) {
    console.log("Highly rated");
} else {
    console.log("Below 8");
}
```

Common comparison operators:

```text
=== equal
!== not equal
>   greater than
<   less than
>=  greater than or equal
<=  less than or equal
```

## Loops

A `for...of` loop is very useful with arrays:

```ts
const genres: string[] = ["Drama", "Action", "Comedy"];

for (const genre of genres) {
    console.log(genre);
}
```

## Arrays of objects

This is extremely important for your movie project.

```ts
interface Movie {
    title: string;
    year: number;
}

const movies: Movie[] = [
    { title: "Alien", year: 1979 },
    { title: "Aliens", year: 1986 },
    { title: "Arrival", year: 2016 }
];
```

Loop through them:

```ts
for (const movie of movies) {
    console.log(movie.title);
}
```

## Why this matters

Eventually your backend may give you an array of movie objects. You need to be comfortable with:

```ts
movies[0]
movies[0].title
movies[0].genres
movies[0].genres[0]
```

before we start putting that data into HTML.

## Compile and run

Compile:

```bash
tsc 02_PRACTICE.ts
```

Run:

```bash
node 02_PRACTICE.js
```

## Stage 0 checklist

Before moving on, you should be able to write:
- a typed variable
- a string array
- an object
- an interface
- a typed object using an interface
- a function with typed parameters
- a function with a return type
- an if statement
- a for...of loop
- an array of typed objects
