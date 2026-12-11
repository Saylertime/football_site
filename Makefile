.PHONY: up build down dowm restart logs ps update

up:
	docker compose up -d

build:
	docker compose build

down:
	docker compose down

dowm: down

restart:
	docker compose restart

logs:
	docker compose logs -f --tail=100

ps:
	docker compose ps

update:
	git pull --ff-only
	docker compose up -d --build
.PHONY: local
local:
	docker start football_web_postgres
	python -m uvicorn app:app --reload --env-file .env --host 127.0.0.1 --port 8000


.PHONY: fitness-build fitness-sync fitness-backfill fitness-test

fitness-build:
	docker compose -f compose.yaml -f compose.fitness.yaml build fitness

fitness-sync:
	docker compose -f compose.yaml -f compose.fitness.yaml run --rm fitness

fitness-backfill:
	docker compose -f compose.yaml -f compose.fitness.yaml run --rm fitness --player-id 4 --limit 100

fitness-test:
	docker compose -f compose.yaml -f compose.fitness.yaml run --rm fitness --player-id 4 --limit 10 --dry-run
