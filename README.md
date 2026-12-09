# MovieMatch

A movie picker that takes personalized recommendations and returns a personalized list of possible movies to watch.

## Team

* **Jacob Blankenship**
* **Josh Cooper**
* **Mario Garza**
* **Scott Gross**
* **Josh Rugebregt**

## Live Site (Render)

* **Frontend (Static Site):** https://moviematch-1.onrender.com
  * **Root Directory:** `MovieMatch-frontend/frontend`
  * **Build Command:** `echo "no build"`
  * **Publish Directory:** `.`
* **Backend API (Web Service):** https://moviematch-t01a.onrender.com
  * **Build Command:** `pip install -r requirements.txt` (or install CPU-only `torch` first to save build time/memory)
  * **Start Command:** `PYTHONPATH=.:backend:model_dev uvicorn backend.backend_api:app --host 0.0.0.0 --port $PORT`
  * **Environment Variables:** Set the same 5 keys from `.env` below in Render.

> `MovieMatch-frontend/frontend/config.js` uses `http://localhost:8000` locally and `https://moviematch-t01a.onrender.com` when deployed.

## Requirements

1. **Git** (to clone the repository)
2. **Python 3.10+**
3. **Make** installed and added to PATH
4. **uv** package manager installed:
   - **Windows (PowerShell):**
     ```powershell
     powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
     ```
   - **macOS / Linux:**
     ```bash
     curl -LsSf https://astral.sh/uv/install.sh | sh
     ```
5. **Python Packages ([`requirements.txt`](requirements.txt))** — FastAPI, Uvicorn, Supabase, PostgreSQL (`psycopg2-binary`), PyTorch, NumPy, and auth helpers (installed via `make deps`).
6. **TMDB & Supabase Accounts (`.env`)**:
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

To run the frontend locally, start `make backend` and open `MovieMatch-frontend/frontend/index.html` (or serve `MovieMatch-frontend/frontend/` with Live Server).

Favorites are saved to the signed-in user's account. Existing browser-only favorites are imported the next time that user logs in. On the main page, signed-in users can choose which account favorites to use as recommendation seeds, either alone or alongside manually entered movies; genres, keywords, and cast are selected by default.

---

> **NOTE:** Need legal accreditation to TMDB in website.

