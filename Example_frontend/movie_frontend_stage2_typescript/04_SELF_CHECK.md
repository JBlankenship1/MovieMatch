# Stage 2 Self-Check

Before submitting, verify each item yourself.

## TypeScript
- [ ] `Movie` interface is unchanged and correct.
- [ ] `movies` is typed as `Movie[]`.
- [ ] I did not manually render `movies[0]`, `movies[1]`, etc.
- [ ] I use a loop to process the movies.
- [ ] I wrote `movieCardHTML(movie: Movie): string`.
- [ ] I wrote `renderMovies(movies: Movie[]): void`.
- [ ] I handle an empty array.
- [ ] Genres use `.join(", ")`.
- [ ] Actors use `.join(", ")`.
- [ ] `tsc` compiles with no errors.

## Browser
- [ ] All five movie cards appear.
- [ ] The cards do not overwrite each other.
- [ ] Each card shows the correct data.
- [ ] The movie container uses a multi-card layout.
- [ ] Browser console has no errors.

## Understanding
I can explain:
- [ ] what `Movie[]` means
- [ ] what `for...of` does
- [ ] why `innerHTML =` inside a loop can be a problem
- [ ] why `movieCardHTML()` returns a string
- [ ] why `renderMovies()` returns `void`
