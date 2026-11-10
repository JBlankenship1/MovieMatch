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
   Create a `.env` file in the root directory (based on `.env.example`) with:
   - `TMDB_API_READ_TOKEN` — TMDB API Read Access Token (Free)
   - `DATABASE_URL` — Supabase PostgreSQL connection string (Free)
   - `JWT_SECRET_KEY` — Secret key for authentication tokens (Free)

> **Note:** You do not need to manually create `.venv` or run `pip`—`make deps` handles virtual environment creation and dependency syncing automatically with `uv`.

## Execution

Run the following commands using `make`:

* `make deps` — Creates the `.venv` and installs/syncs all Python dependencies from `requirements.txt` using `uv`.
* `make movie` — Loads movies from TMDB into Supabase.
* `make genre` — Loads movie genres from TMDB into Supabase and links movie-genre relationships.
* `make users` — Seeds dummy users and userdata into Supabase.
* `make wipe` — Wipes all data from database tables while preserving schemas and relationships.
* `make cloud` (or `make all`) — Runs `deps`, `movie`, `genre`, and `users` in order.
* `make which` — Displays the active Python executable path.

---

> **NOTE:** Need legal accreditation to TMDB in website.

