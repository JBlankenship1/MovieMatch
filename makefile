# MovieMatch dev setup

# make all:   runs all commands
# make deps:  install/update Python packages
# make db:    start the Postgres container and wait until healthcheck passes
# make logs:  disp the database logs
# make cloud: runs cloud instance (supabase) & python packages

MOVIES  := db/movie_load_TMDB.py
GENRE := db/genres_load_TMDB.py
VENV    := .venv

.PHONY: all cloud deps movie genre which

ifeq ($(OS),Windows_NT)
    PYTHON ?= $(VENV)/Scripts/python.exe
else
    PYTHON ?= $(VENV)/bin/python
endif

export PYTHONUNBUFFERED := 1
 
# Runs all commands
all: deps movie genre
 
# Supabase
cloud: deps movie genre
 
# pip does nothing for packages that are already current, installs the ones
# that are missing, and upgrades the ones that are outdated.
deps:
	@echo Verifying python packages from requirements.txt: 
	$(PYTHON) -m pip install -q --upgrade --disable-pip-version-check -r requirements.txt

# Runs movie_load_TMDB.py
movie:
	@echo Loading in movies to DB: 
	$(PYTHON) $(MOVIES)

genre:
	@echo Loading in genres to DB: 
	$(PYTHON) $(GENRE)

# Shows which interpreter make is using
which:
	$(PYTHON) -c "import sys; print(sys.executable)"

# logs:
# 	$(COMPOSE) logs db
 
# --wait blocks until the container's healthcheck passes (see db/docker.yml)
# db:
# 	$(COMPOSE) up -d --wait
 
# down:
# 	$(COMPOSE) down