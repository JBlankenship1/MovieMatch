# MovieMatch dev setup

# make:      runs all commands
# make deps: install/update Python packages
# make db:   start the Postgres container and wait until healthcheck passes
# make load: pull movies from TMDB into the database (top 10k)
# make down: stop the container (also wipes the data (tmpfs))
# make logs: disp the database logs

# To install make package: winget install GnuWin32.Make (Windows)

ifeq ($(OS),Windows_NT)
SHELL := cmd.exe
endif

PYTHON  ?= python
COMPOSE := docker compose -f db/docker.yml
LOADER  := db/load_movies.py

.PHONY: all deps db load down logs

all: deps db load

# Update/Install packages from requirements.txt
deps:
	@echo Verifying python packages from requirements.txt:
	$(PYTHON) -m pip install -q --upgrade --disable-pip-version-check -r requirements.txt

# --wait until the healthcheck passes .yml
db:
	$(COMPOSE) up -d --wait

load:
	$(PYTHON) $(LOADER)

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs db