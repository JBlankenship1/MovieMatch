# Stage 3 Assignment Rubric — 100 points

## 1. HTML structure — 15 points
- `header` and `main` are used appropriately: 5
- movie container exists with the required ID/class: 5
- compiled JavaScript is loaded correctly: 5

## 2. Movie-card buttons — 20 points
- every card contains Like, Dislike, and Watched buttons: 9
- buttons use `type="button"`: 3
- each button contains the correct `data-movie-id`: 5
- every card contains a visible status element: 3

## 3. Event handling — 25 points
- button elements are selected correctly: 5
- `addEventListener("click", ...)` is used: 6
- listeners are attached after the buttons exist: 4
- movie ID is read from `dataset`: 5
- click produces correct visible feedback for that movie: 5

## 4. DOM updates — 15 points
- `textContent` is used appropriately: 5
- `classList` is used for at least one visual selected state: 5
- null/undefined cases are handled safely enough to avoid obvious crashes: 5

## 5. CSS / layout — 20 points
- existing movie grid remains readable: 4
- action buttons use Flexbox: 4
- button padding/border/radius or equivalent box-model styling: 4
- `:hover` state: 3
- `:focus-visible` state: 3
- at least one TypeScript-controlled selected class has a visible CSS effect: 2

## 6. Code clarity — 5 points
- formatting, naming, and function organization are readable: 5

## Passing target
85/100 before moving to Stage 4.

## Not required yet
- saving choices in a database
- `fetch()`
- FastAPI integration
- search/filtering
- persistent application state
