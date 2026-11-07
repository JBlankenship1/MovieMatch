# Stage 3 — Interactive Movie Cards

## Goal
Turn the static Stage 2 movie grid into an interactive browser UI using buttons, events, CSS states, and small DOM updates.

You are **not** connecting to FastAPI yet. This stage prepares you for that by teaching the browser interaction model you will later use for Like, Dislike, Watched, Save, Search, and API requests.

## You should be able to explain these by the end
- The roles of HTML, CSS, the DOM, and TypeScript in a browser page.
- When to use an `id`, a `class`, and a `data-*` attribute.
- Why `<button type="button">` is preferable to a clickable `<div>`.
- The CSS box model and basic Flexbox layout.
- `:hover`, `:focus-visible`, `:disabled`, and a custom selected class.
- `getElementById`, `querySelector`, and `querySelectorAll`.
- `addEventListener("click", ...)`.
- Why dynamically generated buttons must exist before listeners are attached.
- How `dataset`, `textContent`, and `classList` let TypeScript update the UI.

## Suggested order
1. `01_STAGE3_SLIDES.pptx`
2. `02_LEARN_STAGE3.md`
3. `03_GUIDED_DRILLS.html` + `03_GUIDED_DRILLS.ts`
4. `04_SELF_CHECK.md`
5. `assignment/`
6. Review your work against `05_GRADING_RUBRIC.md`

## Stage 3 practical target
Each movie card will have:
- Like
- Dislike
- Watched
- a status line that changes when the user clicks a button

The practical also requires useful button styling, hover/focus states, and a clean action-row layout.

## Important boundary
Stage 3 stores no permanent data. Reloading the page may reset the buttons. Persistent state and filtering belong in the next stages.
