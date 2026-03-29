# =============================================================================
# Folio — Makefile
# =============================================================================
# Usage: make <target>
#
# Prerequisites:
#   - Docker Desktop (or Colima on macOS/Linux) must be running
#   - A .env file must exist (cp .env.example .env and fill in values)
#
# All targets use `docker compose` (v2 plugin syntax, not `docker-compose` v1).
# =============================================================================

# Load .env so Make can reference variables directly (e.g. $$POSTGRES_USER).
# The -include directive silently skips the file if it doesn't exist, which
# prevents a hard error when running `make` before .env has been created.
-include .env
export

# .PHONY declares targets that don't correspond to files on disk.
# Without this, Make would skip a target if a file with the same name exists.
.PHONY: up up-dev down down-v logs reset-db ps build-all prepare-minio-seed minio-init seed-db help

# Default target: show help
.DEFAULT_GOAL := help

# =============================================================================
# Core lifecycle targets
# =============================================================================

## up: Start all services (postgres, redis, minio, backend, frontend)
up:
	docker compose up -d
	@echo ""
	@echo "All services started. Access points:"
	@echo "  Frontend:      http://localhost"
	@echo "  Backend API:   http://localhost:8080/api"
	@echo "  MinIO Console: http://localhost:9001"

## up-dev: Start infra only (postgres, redis, minio) — run backend/frontend locally
up-dev:
	docker compose --profile dev up -d
	@echo ""
	@echo "Infra services started. Run your services locally:"
	@echo "  Backend:  cd folio && ./gradlew bootRun   (Windows: gradlew.bat bootRun)"
	@echo "  Frontend: cd folio-frontend && npm run dev"
	@echo ""
	@echo "Backend will connect to:"
	@echo "  PostgreSQL: localhost:5433  (host port; see docker-compose.yml)"
	@echo "  Redis:      localhost:6379  (published for host-side bootRun)"
	@echo "  MinIO:      http://localhost:9000"

## down: Stop all running containers (preserves volumes)
down:
	docker compose down

## down-v: Stop all containers AND destroy all volumes (DESTRUCTIVE — data is lost)
down-v:
	@echo "WARNING: This will permanently delete all data in postgres_data and minio_data volumes."
	@echo "Press Ctrl+C within 5 seconds to cancel..."
	@sleep 5
	docker compose down -v
	@echo "All containers and volumes removed."

## logs: Tail logs for a specific service. Usage: make logs service=folio-backend
logs:
	docker compose logs -f $(service)

## ps: Show status of all Folio containers
ps:
	docker compose ps

## build-all: Rebuild all images from scratch (no Docker layer cache)
build-all:
	docker compose build --no-cache

# =============================================================================
# Database targets
# =============================================================================

## reset-db: Wipe the postgres volume and restart with a clean database
## WARNING: All data in folio_db is permanently deleted.
reset-db:
	@echo "Stopping postgres and destroying its volume..."
	docker compose stop postgres
	docker compose rm -f postgres
	docker volume rm folio_postgres_data 2>/dev/null || true
	@echo "Starting fresh postgres container..."
	docker compose up -d postgres
	@echo "Waiting for postgres to be healthy..."
	@until docker compose exec postgres pg_isready -U $${POSTGRES_USER} -d folio_db > /dev/null 2>&1; do \
		printf '.'; \
		sleep 1; \
	done
	@echo ""
	@echo "DB reset complete. Postgres is healthy and ready."

## seed-db: Re-apply seed SQL manually (normally Flyway V3 runs on backend startup)
## Requires: postgres running; copy SQL into container or use psql from host.
## Prefer: start backend once — Flyway applies classpath migrations including seed data.
seed-db:
	@echo "Seed data is applied by Flyway when the Spring Boot app starts (see folio/src/main/resources/db/migration/)."
	@echo "To re-seed from scratch: make reset-db, then cd folio && ./gradlew bootRun (or docker compose up folio-backend)."

# =============================================================================
# MinIO targets
# =============================================================================

## prepare-minio-seed: Generate dummy cover JPEGs under infra/minio/seed-covers (matches Flyway V3 keys)
prepare-minio-seed:
	python infra/minio/prepare_seed_covers.py

## minio-init: Create the folio-covers bucket, public read policy, and upload seed cover images
## Run this once after `make up-dev` or `make up` on a fresh environment.
## Safe to run multiple times — mc mb is idempotent with the --ignore-existing flag.
## Windows (Chocolatey Make + cmd.exe): use `pwsh -File infra/minio/minio-init.ps1` if this target fails.
minio-init: prepare-minio-seed
	@echo "Initialising MinIO bucket 'folio-covers'..."
	@echo "Waiting for MinIO to be healthy..."
	@until curl -sf http://localhost:9000/minio/health/live > /dev/null 2>&1; do \
		printf '.'; \
		sleep 2; \
	done
	@echo ""
	@echo "MinIO is healthy. Configuring bucket..."
	docker run --rm \
		--network folio_folio-net \
		-v "$(CURDIR)/infra/minio/seed-covers:/seed" \
		--entrypoint sh \
		minio/mc:latest -c " \
			mc alias set folio http://minio:9000 $${MINIO_ROOT_USER} $${MINIO_ROOT_PASSWORD} && \
			mc mb --ignore-existing folio/folio-covers && \
			mc anonymous set download folio/folio-covers && \
			mc mirror --overwrite /seed/ folio/folio-covers/ && \
			mc ilm rule add --expire-days 1 --prefix '' --tags 'upload-status=incomplete' folio/folio-covers || true \
		"
	@echo "MinIO bucket 'folio-covers' is ready with public read access."
	@echo "Console: http://localhost:9001 (login: $${MINIO_ROOT_USER})"

# =============================================================================
# Help
# =============================================================================

## help: Show this help message
help:
	@echo ""
	@echo "Folio — Available Make Targets"
	@echo "================================"
	@grep -E '^## ' Makefile | sed 's/## /  /'
	@echo ""
	@echo "Examples:"
	@echo "  make up-dev              # Start infra only (dev mode)"
	@echo "  make logs service=redis  # Tail Redis logs"
	@echo "  make down-v              # Destroy everything (with 5s warning)"
