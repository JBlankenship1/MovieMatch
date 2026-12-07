# MovieMatch

A movie picker that takes personalized recommendations and returns a personalized list of possible movies to watch.

## Team

* **Jacob Blankenship**
* **Josh Cooper**
* **Mario Garza**
* **Scott Gross**
* **Josh Rugebregt**

## Requirements

1. **Git** (to clone the repository)
2. **Make** installed and added to PATH
3. **uv** package manager installed:
   - **Windows (PowerShell):**
     ```powershell
     powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
     ```
   - **macOS / Linux:**
     ```bash
     curl -LsSf https://astral.sh/uv/install.sh | sh
     ```
4. **Environment Variables (`.env`)**:
   Create a `.env` file in the root directory based on `.env.example`, and replace every placeholder:
   - `TMDB_API_READ_TOKEN` — TMDB API read access token.
   - `FAKE_DATABASE_URL` — Supabase project URL (for example, `https://your-project-ref.supabase.co`). This is the backend's existing variable name; it is not a fake database URL.
   - `DATABASE_SECRET_KEY` — Supabase API key used by the backend. Keep it private.
   - `DATABASE_URL` — Supabase PostgreSQL connection string used by the database scripts and model.
   - `JWT_SECRET_KEY` — Long, private secret used to sign login tokens.

> **Note:** You do not need to manually create `.venv` or run `pip`—`make deps` handles virtual environment creation and dependency syncing automatically with `uv`.

## Execution

Run the following commands using `make`:

* `make deps` — Creates the `.venv` and installs/syncs all Python dependencies from `requirements.txt` using `uv`.
* `make movie` — Loads movies from TMDB into Supabase.
* `make genre` — Loads movie genres from TMDB into Supabase and links movie-genre relationships.
* `make users` — Seeds dummy users and userdata into Supabase.
* `make wipe` — Wipes all data from database tables while preserving schemas and relationships.
* `make cloud` (or `make all`) — Runs `deps`, `movie`, `genre`, and `users` in order.
* `make backend` — Starts the FastAPI backend.
* `make which` — Displays the active Python executable path.

Favorites are saved to the signed-in user's account. Existing browser-only favorites are imported the next time that user logs in. On the main page, signed-in users can choose which account favorites to use as recommendation seeds, either alone or alongside manually entered movies; genres, keywords, and cast are selected by default.

---

> **NOTE:** Need legal accreditation to TMDB in website.

