# Stage 3 Lesson — HTML, CSS, Buttons, and Browser Events

## 1. The browser has four layers you should keep separate

### HTML: structure
HTML describes what exists on the page.

```html
<article class="movie-card">
    <h2>Alien</h2>
    <button type="button">Like</button>
</article>
```

### CSS: presentation
CSS controls how those elements look and how they are arranged.

```css
.movie-card {
    padding: 1rem;
    border: 1px solid  #aaa;
}
```

### DOM: the browser's live representation of the HTML
TypeScript does not directly manipulate the source `.html` file. It works with DOM objects created by the browser.

```ts
const button = document.getElementById("like-button");
```

### TypeScript: behavior
TypeScript decides what should happen when the user interacts with the page.

```ts
button?.addEventListener("click", () => {
    console.log("The button was clicked");
});
```

A useful mental model is:

```text
HTML creates elements
      ↓
CSS styles elements
      ↓
Browser creates DOM objects
      ↓
TypeScript listens for events
      ↓
TypeScript changes DOM objects
      ↓
Browser redraws the page
```

---

## 2. Semantic HTML

You can make almost everything with `<div>`, but more descriptive elements communicate meaning.

Useful elements for MovieMatch:

```html
<header>...</header>
<main>...</main>
<section>...</section>
<article>...</article>
<button type="button">Like</button>
```

A movie card is a good candidate for `<article>` because it is a self-contained piece of content.

A button should normally be a real `<button>`, not a `<div>` pretending to be one. Real buttons already support keyboard interaction and button semantics.

---

## 3. `id`, `class`, and `data-*`

These solve different problems.

### `id`
Use an `id` for one unique element.

```html
<div id="movie-container"></div>
```

```ts
const container = document.getElementById("movie-container");
```

### `class`
Use a class for a group of elements that share styling or behavior.

```html
<button class="like-button">Like</button>
<button class="like-button">Like</button>
```

```css
.like-button {
    font-weight: bold;
}
```

### `data-*`
Use `data-*` attributes to attach small pieces of application information to an element.

```html
<button class="like-button" data-movie-id="603">Like</button>
```

TypeScript reads it with `dataset`:

```ts
const movieId = button.dataset.movieId;
```

HTML uses kebab-case:

```html
data-movie-id
```

TypeScript exposes it as camelCase:

```ts
button.dataset.movieId
```

For MovieMatch, a numeric movie ID is better than a title because titles are not guaranteed to be unique.

---

## 4. Button basics

Use:

```html
<button type="button">Like</button>
```

The `type="button"` is especially useful once buttons live inside forms, because it prevents an ordinary action button from behaving like a form submit button.

You can disable a button in HTML:

```html
<button type="button" disabled>Watched</button>
```

Or with TypeScript:

```ts
button.disabled = true;
```

You can change its text:

```ts
button.textContent = "Liked";
```

---

## 5. CSS box model

Every element is laid out as nested boxes:

```text
margin
┌─────────────────────────────┐
│ border                      │
│ ┌─────────────────────────┐ │
│ │ padding                 │ │
│ │ ┌─────────────────────┐ │ │
│ │ │ content             │ │ │
│ │ └─────────────────────┘ │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

- `content`: text/image/button content
- `padding`: space inside the border
- `border`: edge around the element
- `margin`: space outside the element

Example:

```css
.movie-card {
    padding: 1rem;
    border: 1px solid #aaa;
    margin: 0;
}
```

---

## 6. Flexbox for an action row

CSS Grid is excellent for the movie-card grid. Flexbox is convenient for a row of controls inside one card.

```html
<div class="movie-actions">
    <button type="button">Like</button>
    <button type="button">Dislike</button>
    <button type="button">Watched</button>
</div>
```

```css
.movie-actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
}
```

Think:

- Grid: arrange cards across rows and columns.
- Flexbox: arrange controls along one main direction.

---

## 7. CSS interaction states

### Hover

```css
.movie-actions button:hover {
    transform: translateY(-1px);
}
```

### Keyboard focus

```css
.movie-actions button:focus-visible {
    outline: 3px solid currentColor;
    outline-offset: 2px;
}
```

Do not remove focus indicators unless you replace them with another clear indicator.

### Disabled

```css
.movie-actions button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
```

### A class controlled by TypeScript

```css
.selected {
    font-weight: bold;
}
```

```ts
button.classList.add("selected");
```

CSS decides what `.selected` looks like. TypeScript decides when the class should be present.

---

## 8. Selecting DOM elements

### One known unique element

```ts
const container = document.getElementById("movie-container");
```

### First element matching a CSS selector

```ts
const firstCard = document.querySelector(".movie-card");
```

### Every element matching a selector

```ts
const likeButtons = document.querySelectorAll<HTMLButtonElement>(".like-button");
```

The `<HTMLButtonElement>` tells TypeScript what kind of DOM element you expect.

Now each value in this loop is known to be a button:

```ts
for (const button of likeButtons) {
    console.log(button.textContent);
}
```

---

## 9. Events

A user action creates an event. You register a callback that should run when that event happens.

```ts
button.addEventListener("click", () => {
    console.log("clicked");
});
```

Read it as:

> When this button receives a click event, run this function.

The callback is not executed when the page is compiled. It runs later, when the event occurs.

---

## 10. Dynamic HTML creates a timing issue

Your Stage 2 page creates movie cards with `innerHTML`.

Before rendering:

```text
#movie-container
    (empty)
```

After `renderMovies(movies)`:

```text
#movie-container
    movie card
        Like button
    movie card
        Like button
    ...
```

Therefore this order is wrong:

```ts
attachMovieButtonListeners();
renderMovies(movies);
```

The buttons do not exist yet when the first function looks for them.

Use:

```ts
renderMovies(movies);
attachMovieButtonListeners();
```

Later, when we build more advanced rendering, we will revisit better ways to manage events after re-rendering.

---

## 11. Identifying which movie was clicked

Add a stable ID to the interface:

```ts
interface Movie {
    id: number;
    title: string;
    // ...
}
```

Generate a button containing the ID:

```ts
<button
    type="button"
    class="like-button"
    data-movie-id="${movie.id}"
>
    Like
</button>
```

Then:

```ts
const likeButtons = document.querySelectorAll<HTMLButtonElement>(".like-button");

for (const button of likeButtons) {
    button.addEventListener("click", () => {
        const movieId = button.dataset.movieId;
        console.log(`Liked movie ${movieId}`);
    });
}
```

Remember that `dataset.movieId` is a string (or possibly undefined). If you need it as a number:

```ts
const movieId = Number(button.dataset.movieId);
```

---

## 12. Updating visible feedback

A simple status element can have a unique ID:

```html
<p id="status-603">No reaction yet.</p>
```

Generated version:

```ts
<p id="status-${movie.id}" class="movie-status">No reaction yet.</p>
```

Then after a click:

```ts
const status = document.getElementById(`status-${movieId}`);

if (status) {
    status.textContent = "You liked this movie.";
}
```

This is temporary UI state. Refreshing the page resets it because we have not stored anything in a database yet.

---

## 13. A useful function boundary

Keep rendering separate from listener setup:

```ts
function renderMovies(movies: Movie[]): void {
    // build the cards and place them in the DOM
}

function attachMovieButtonListeners(): void {
    // find the newly-created buttons
    // attach click handlers
}

renderMovies(movies);
attachMovieButtonListeners();
```

Later your data source can change from a hard-coded array to FastAPI without throwing away these ideas.

---

## 14. Debugging browser interactions

When a click appears to do nothing, check this chain in order:

1. Does the button exist in the browser inspector?
2. Does its class name match the selector in TypeScript?
3. Did you attach listeners after rendering?
4. Put `console.log("clicked")` inside the callback. Does it appear?
5. Does `button.dataset.movieId` contain the expected value?
6. Does the status element ID match the ID TypeScript is searching for?
7. Check the browser console for errors.

This is more reliable than randomly changing code.

---

## References for further reading
- MDN Web Docs — `<button>`
- MDN Web Docs — CSS Box Model
- MDN Web Docs — Flexbox
- MDN Web Docs — `EventTarget.addEventListener()`
- MDN Web Docs — Using data attributes
- MDN Web Docs — `Element.classList`
