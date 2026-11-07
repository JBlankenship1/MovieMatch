# Stage 3 Self-Check

Answer these without looking at the lesson first.

1. What is the difference between an `id` and a `class`?
2. What problem does a `data-*` attribute solve?
3. In `data-movie-id="603"`, what property name appears under `button.dataset`?
4. Why is a real `<button>` usually better than a clickable `<div>`?
5. What are the four layers of the CSS box model, from inside to outside?
6. When is Flexbox a convenient choice in MovieMatch?
7. What is the difference between `querySelector()` and `querySelectorAll()`?
8. In your own words, what does `addEventListener("click", callback)` do?
9. Why would this order fail for dynamically-rendered buttons?

```ts
attachMovieButtonListeners();
renderMovies(movies);
```

10. What does `textContent` change?
11. What does `classList.add("selected")` change?
12. Why is a numeric movie ID generally safer for `data-movie-id` than the movie title?
13. Where would you look first if clicking a button produces no visible result?
14. Does this stage permanently save a Like or Watched choice? Why or why not?

## Ready to continue when...
You should be able to explain the event flow below without memorizing code:

```text
render cards
    ↓
buttons now exist in the DOM
    ↓
select buttons
    ↓
attach click listeners
    ↓
user clicks
    ↓
read data-movie-id
    ↓
update text/class in the DOM
```
