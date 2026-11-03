# MovieMatch dev setup

# make all:   runs all commands
# make venv:  create the .venv virtual environment if it doesn't exist
# make deps:  install/update Python packages
# make cloud: runs cloud instance (supabase) & python packages
# make which: show which interpreter make is using

MOVIES  := db/movie_load_TMDB.py
GENRE   := db/genres_load_TMDB.py
VENV    := .venv

.PHONY: all cloud venv deps movie genre which

ifeq ($(OS),Windows_NT)
    BOOT_PYTHON ?= python
    VENV_PY     := $(VENV)/Scripts/python.exe
else
    BOOT_PYTHON ?= python3
    VENV_PY     := $(VENV)/bin/python
endif

PYTHON ?= $(VENV_PY)

export PYTHONUNBUFFERED := 1

# Runs all commands
all: deps genre movie

# Supabase
cloud: deps genre movie

# Creates .venv only if it isn't there yet
venv:
ifeq ($(wildcard $(VENV_PY)),)
	$(BOOT_PYTHON) -m venv $(VENV)
endif

# pip does nothing for packages that are already current, installs the ones
# that are missing, and upgrades the ones that are outdated.
deps: venv
	$(info Verifying python packages from requirements.txt:)
	$(PYTHON) -m pip install -q --upgrade --disable-pip-version-check -r requirements.txt

movie:
	$(info Loading in movies to DB:)
	$(PYTHON) $(MOVIES)

genre:
	$(info Loading in genres to DB:)
	$(PYTHON) $(GENRE)

which:
	$(PYTHON) -c "import sys; print(sys.executable)"