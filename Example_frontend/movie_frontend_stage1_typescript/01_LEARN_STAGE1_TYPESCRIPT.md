# Movie Frontend Learning Path — Stage 1 (TypeScript)

## Goal
Learn the data → TypeScript → HTML flow before adding APIs or ML.

### HTML
HTML is page structure.

```html
<div id="movie-container"></div>
```

### CSS
CSS controls appearance.

```css
.movie-card {
    width: 320px;
    padding: 20px;
    border: 1px solid black;
}
```

### TypeScript
TypeScript is JavaScript with type checking.

```ts
const title: string = "Alien";
```

Browsers do not run TypeScript directly. You write `script.ts`, then compile it to `script.js`.

```text
script.ts -> TypeScript compiler -> script.js -> browser
```

## Interfaces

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
```

Then:

```ts
const movie: Movie = {
    title: "The Martian",
    releaseYear: 2015,
    poster: "poster.jpg",
    description: "An astronaut is stranded on Mars.",
    genres: ["Science Fiction", "Adventure"],
    actors: ["Matt Damon"],
    rating: 8.0
};
```

Access fields with:

```ts
movie.title
movie.releaseYear
movie.genres
```

TypeScript catches bad field names such as:

```ts
movie.year
```

if `year` is not in the interface.

## Arrays

```ts
movie.genres.join(", ")
movie.actors.join(", ")
```

turn arrays into readable comma-separated text.

## Connecting files

In HTML:

```html
<link rel="stylesheet" href="style.css">
```

Near the bottom of `<body>`:

```html
<script src="script.js"></script>
```

The browser loads the compiled JavaScript, not `script.ts`.

## Finding an element

```ts
const container = document.getElementById("movie-container");
```

Because it might return `null`, check it:

```ts
if (container) {
    container.innerHTML = "<h2>Hello</h2>";
}
```

## Template literals

```ts
container.innerHTML = `
    <h2>${movie.title}</h2>
    <p>${movie.description}</p>
`;
```

`${...}` inserts a TypeScript/JavaScript value.

## Mental model

```text
Movie interface
    ↓
typed movie object
    ↓
movie.title / movie.poster / ...
    ↓
template literal
    ↓
container.innerHTML
    ↓
browser
```

You should understand:
- HTML = structure
- CSS = appearance
- TypeScript = JavaScript + type checking
- `interface` defines an object shape
- `string[]` means an array of strings
- `movie.title` accesses a field
- `.join(", ")` formats arrays
- `getElementById()` finds an element
- it may return `null`
- `${...}` inserts values into a template literal
