# MovieMatch dev setup

# make:      runs all commands
# make deps: install/update Python packages
# make db:   start the Postgres container and wait until healthcheck passes
# make load: pull movies from TMDB into the database (top 10k)
# make down: stop the container (also wipes the data (tmpfs))
# make logs: disp the database logs

# To install make package: winget install GnuWin32.Make (Windows)
# To install docker: winget install Docker.DockerDesktop

ifeq ($(OS),Windows_NT)
SHELL := cmd.exe
endif
 
PYTHON  ?= python3
COMPOSE := docker compose -f db/docker.yml
LOADER  := db/load_movies.py
 
.PHONY: all cloud deps db load down logs
 
all: deps db load
 
# Hosted database: skips Docker entirely
cloud: deps load
 
# pip does nothing for packages that are already current, installs the ones
# that are missing, and upgrades the ones that are outdated.
deps:
	@echo Verifying python packages from requirements.txt:
	$(PYTHON) -m pip install -q --upgrade --disable-pip-version-check -r requirements.txt
 
# --wait blocks until the container's healthcheck passes (see db/docker.yml)
db:
	$(COMPOSE) up -d --wait
 
load:
	$(PYTHON) $(LOADER)
 
down:
	$(COMPOSE) down
 
logs:
	$(COMPOSE) logs db
