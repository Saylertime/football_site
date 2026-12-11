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
	docker compose -f compose.yaml -f compose.fitness.yaml build web fitness
	docker compose up -d web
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
	docker compose -f compose.yaml -f compose.fitness.yaml run --rm fitness --player-id 4 --limit 30 --dry-run

.PHONY: local-stop
local-stop:
	docker stop football_web_postgres

.PHONY: local-db
local-db:
	docker start football_web_postgres

.PHONY: local-db-shell
local-db-shell:
	docker exec -it football_web_postgres psql -U football -d football

.PHONY: local-db-logs
local-db-logs:
	docker logs -f --tail=100 football_web_postgres

.PHONY: local-fitness-sync
local-fitness-sync:
	python -m integrations.auto_sync --player-id 4 --limit 30

.PHONY: local-fitness-test
local-fitness-test:
	python -m integrations.auto_sync --player-id 4 --limit 30 --dry-run

.PHONY: local-fitness-backfill
local-fitness-backfill:
	python -m integrations.auto_sync --player-id 4 --limit 100

.PHONY: local-fitness-api
local-fitness-api:
	curl -fsS http://127.0.0.1:8000/api/fitness | python3 -m json.tool

.PHONY: fitness-logs
fitness-logs:
	sudo journalctl -u footbud-fitness.service -n 100 --no-pager

.PHONY: fitness-logs-live
fitness-logs-live:
	sudo journalctl -u footbud-fitness.service -f

.PHONY: fitness-status
fitness-status:
	systemctl list-timers --all footbud-fitness.timer

.PHONY: fitness-enable
fitness-enable:
	sudo systemctl enable --now footbud-fitness.timer

.PHONY: fitness-disable
fitness-disable:
	sudo systemctl disable --now footbud-fitness.timer

.PHONY: fitness-run
fitness-run:
	sudo systemctl start footbud-fitness.service

.PHONY: fitness-db
fitness-db:
	docker exec -it football_postgres psql -U sayler -d postgres

.PHONY: fitness-api
fitness-api:
	curl -fsS http://127.0.0.1:8090/api/fitness | python3 -m json.tool

.PHONY: fitness-rebuild
fitness-rebuild:
	docker compose -f compose.yaml -f compose.fitness.yaml build --no-cache fitness

.PHONY: fitness-data
fitness-data:
	docker exec football_postgres psql -U sayler -d postgres -c "SELECT g.played_at, p.name, f.steps, f.calories, f.avg_heart_rate, f.max_heart_rate, f.is_public FROM game_fitness_stats f JOIN games g ON g.id = f.game_id JOIN players p ON p.id = f.player_id ORDER BY g.played_at DESC;"
