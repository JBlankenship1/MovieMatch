# MovieMatch dev setup1

# Requirements: make (MSYS2 or choco install make), and uv:
# Windows: powershell -c "irm https://astral.sh/uv/install.ps1 | iex"
# Mac: curl -LsSf https://astral.sh/uv/install.sh | sh

# make all:     runs all commands
# make venv:    create the .venv virtual environment if it doesn't exist
# make deps:    install/update Python packages (using uv)
# make cloud:   runs cloud instance (supabase) & python packages
# make wipe:    deletes all records (preserves schema)
# make drop:    drops all tables
# make backend: runs the FastAPI backend server (using uvicorn)
# make which:   show which interpreter make is using

MOVIES  := db/movie_load_TMDB.py
GENRE   := db/genres_load_TMDB.py
USERS	:= db/dummy_users.py
WIPE	:= db/wipe_db_data.py
DROP	:= db/drop_db_table.py
BACKEND := backend.backend_api:app
VENV    := .venv

.PHONY: all cloud venv deps movie genre users wipe drop backend which

ifeq ($(OS),Windows_NT)
    VENV_PY     := $(VENV)/Scripts/python.exe
    UV          := $(USERPROFILE)/.local/bin/uv.exe
else
    VENV_PY     := $(VENV)/bin/python
    UV          := uv
endif

PYTHON ?= $(VENV_PY)

export PYTHONUNBUFFERED := 1

# Runs all commands
all: venv deps movie genre users which

# Supabase
cloud: deps movie genre users

# Creates .venv only if it isn't there yet (using uv)
venv:
ifeq ($(wildcard $(VENV_PY)),)
	$(UV) venv $(VENV)
endif

# uv pip is fast and deterministic — installs exactly what's needed.
deps: venv
	$(info Syncing python packages from requirements.txt:)
	$(UV) pip install --python $(VENV_PY) -r requirements.txt

movie:
	$(info Loading in movies to DB:)
	$(PYTHON) $(MOVIES)

genre:
	$(info Loading in genres to DB:)
	$(PYTHON) $(GENRE)

users:
	$(info Loading in dummy users to DB:)
	$(PYTHON) $(USERS)

wipe:
	$(info Wiping all records across DB:)
	$(PYTHON) $(WIPE)

drop:
	$(info Deleting all tables across DB:)
	$(PYTHON) $(DROP)

backend:
	$(info Starting FastAPI backend server with uvicorn:)
	$(PYTHON) -m uvicorn $(BACKEND) --reload --reload-dir backend --reload-dir model_dev --reload-dir db

which:
	$(PYTHON) -c "import sys; print(sys.executable)"

