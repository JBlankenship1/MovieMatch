# Stage 2 Learning Guide — Arrays, Loops, Functions, and Multiple Movie Cards

## 1. From one movie to many movies

Stage 1 used one object:

```ts
const movie: Movie = {
    title: "The Martian",
    releaseYear: 2015,
    // ...
};
```

Stage 2 uses an **array of Movie objects**:

```ts
const movies: Movie[] = [
    {
        title: "Alien",
        releaseYear: 1979,
        // ...
    },
    {
        title: "Arrival",
        releaseYear: 2016,
        // ...
    }
];
```

`Movie[]` means:

> an array where every element must match the `Movie` interface.

---

## 2. Accessing one movie by index

Arrays start at index 0.

```ts
movies[0]
```

is the first `Movie` object.

```ts
movies[0].title
```

is the title field of the first movie.

If:

```ts
movies[0].title === "Alien"
```

then:

```ts
console.log(movies[0].title);
```

prints:

```text
Alien
```

This is useful for understanding the structure, but you do **not** want to manually write `movies[0]`, `movies[1]`, `movies[2]` for every result. That is why we use loops.

---

## 3. `for...of` loops

A `for...of` loop visits every element in an array.

```ts
for (const movie of movies) {
    console.log(movie.title);
}
```

Read it as:

> For each movie inside movies, run this code.

If the array contains 5 movies, the loop executes 5 times.

Inside the loop, `movie` refers to the current object.

```text
iteration 1 -> first movie
iteration 2 -> second movie
iteration 3 -> third movie
...
```

This is exactly what you need when an ML model or backend eventually returns an unknown number of recommendations.

---

## 4. The common rendering mistake: overwriting

Suppose you do this:

```ts
for (const movie of movies) {
    container.innerHTML = `<h2>${movie.title}</h2>`;
}
```

This does **not** display every movie.

Every iteration replaces the previous `innerHTML`.

If the titles are:

```text
Alien
Arrival
The Matrix
```

then the browser repeatedly does:

```text
Alien
↓ replaced by
Arrival
↓ replaced by
The Matrix
```

Only the last movie remains.

---

## 5. Build the full HTML first

A simple solution is an accumulator string.

```ts
let html = "";

for (const movie of movies) {
    html += `<h2>${movie.title}</h2>`;
}

container.innerHTML = html;
```

Now each loop adds to the string instead of replacing the page.

Think of `+=` as:

```text
old value + new value
```

After three movies, `html` contains all three headings.

---

## 6. Put repeated work in a function

Instead of building each movie card directly inside the loop, create a function for **one card**:

```ts
function movieCardHTML(movie: Movie): string {
    return `
        <div class="movie-card">
            <img src="${movie.poster}" alt="${movie.title} poster">
            <h2>${movie.title}</h2>
            <p>${movie.releaseYear}</p>
        </div>
    `;
}
```

Important parts:

```ts
movie: Movie
```

means the function accepts one Movie object.

```ts
: string
```

after the parentheses means the function returns a string.

Then:

```ts
const card = movieCardHTML(movies[0]);
```

creates the HTML string for the first movie.

---

## 7. A function to render the whole array

Now separate these two responsibilities:

```text
movieCardHTML(movie)
    -> knows how ONE movie looks

renderMovies(movies)
    -> knows how to display MANY movies
```

Example pattern:

```ts
function renderMovies(movies: Movie[]): void {
    const container = document.getElementById("movie-container");

    if (!container) {
        return;
    }

    let html = "";

    for (const movie of movies) {
        html += movieCardHTML(movie);
    }

    container.innerHTML = html;
}
```

Notice:

```ts
movies: Movie[]
```

The function receives an array of Movie objects.

And:

```ts
: void
```

means it does not return a useful value. Its job is to change the page.

---

## 8. Early return

This pattern:

```ts
if (!container) {
    return;
}
```

means:

> If the element was not found, stop the function now.

After that check, TypeScript knows `container` exists.

This often keeps code cleaner than nesting everything inside:

```ts
if (container) {
    // a large amount of code
}
```

Both approaches are valid.

---

## 9. Empty arrays

What if the backend eventually returns:

```ts
[]
```

There are no recommendations to render.

Check:

```ts
if (movies.length === 0) {
    container.innerHTML = "<p>No movies found.</p>";
    return;
}
```

This is your first simple **UI state**.

Later we will also add:

- Loading
- Error
- No results
- Successful results

---

## 10. Complete Stage 2 rendering pattern

Study the structure, not just the syntax:

```ts
interface Movie {
    title: string;
    releaseYear: number;
    poster: string;
    description: string;
    genres: string[];
    actors: string[];
    rating: number;
}

function movieCardHTML(movie: Movie): string {
    return `
        <div class="movie-card">
            <img src="${movie.poster}" alt="${movie.title} poster">
            <h2>${movie.title}</h2>
            <p>${movie.releaseYear}</p>
            <p>${movie.description}</p>
            <p>Genres: ${movie.genres.join(", ")}</p>
            <p>Actors: ${movie.actors.join(", ")}</p>
            <p>Rating: ${movie.rating}</p>
        </div>
    `;
}

function renderMovies(movies: Movie[]): void {
    const container = document.getElementById("movie-container");

    if (!container) {
        return;
    }

    if (movies.length === 0) {
        container.innerHTML = "<p>No movies found.</p>";
        return;
    }

    let html = "";

    for (const movie of movies) {
        html += movieCardHTML(movie);
    }

    container.innerHTML = html;
}

renderMovies(movies);
```

The key architecture is:

```text
DATA
Movie[]
  ↓
renderMovies()
  ↓
loop over each Movie
  ↓
movieCardHTML(movie)
  ↓
one HTML string per movie
  ↓
all cards inserted into container
```

---

## 11. CSS Grid for multiple cards

Stage 1 needed only one card. Stage 2 needs a layout for many cards.

HTML:

```html
<div id="movie-container" class="movie-grid"></div>
```

CSS:

```css
.movie-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 20px;
}
```

You do not need to memorize that line yet.

Understand the purpose:

- `display: grid` creates a grid layout.
- `gap` adds space between cards.
- `auto-fit` allows the number of columns to adapt to available width.
- `minmax(240px, 1fr)` means cards should not shrink below about 240px, but may expand.

This is a good pattern for a movie-results page.

---

## 12. Debugging strategy

When multiple cards do not display, debug from the data outward.

### Step 1: Check the array

```ts
console.log(movies);
```

### Step 2: Check the loop

```ts
for (const movie of movies) {
    console.log(movie.title);
}
```

If every title prints, the loop works.

### Step 3: Check one card

```ts
console.log(movieCardHTML(movies[0]));
```

### Step 4: Check the container

```ts
console.log(document.getElementById("movie-container"));
```

### Step 5: Check browser DevTools

Look at:

- Console
- Elements
- Network later when APIs are introduced

This approach is much better than randomly changing code.

---

# Stage 2 concepts you should be able to explain

Before moving to Stage 3, you should be able to explain:

1. What `Movie[]` means.
2. Why array indexes start at 0.
3. What `for (const movie of movies)` does.
4. Why assigning `innerHTML` inside a loop can leave only the last item.
5. Why an accumulator string works.
6. What a function parameter like `movie: Movie` means.
7. What a return type like `: string` means.
8. What `: void` means.
9. Why an empty array should be handled explicitly.
10. Why separating `movieCardHTML()` from `renderMovies()` makes the code easier to maintain.
