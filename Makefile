SHELL := /bin/bash

# Local dockerized DB (matches docker-compose.yml)
LOCAL_HOST ?= 127.0.0.1
LOCAL_PORT ?= 5433
LOCAL_DB ?= unbox-development
LOCAL_USER ?= admin
LOCAL_PASSWORD ?= password

# Prod DB connection (set before running prod targets)
PROD_HOST ?=
PROD_PORT ?= 5432
PROD_DB ?=
PROD_USER ?=
PROD_PASSWORD ?=

# Dump path (custom format, good for pg_restore)
# Fixed once per make invocation to avoid different filenames across targets.
DATE_STAMP := $(shell date +%F_%H%M%S)
DUMP_FILE ?= sql/manual/prod_unbox_$(DATE_STAMP).dump

.PHONY: help check-pg-tools db-up db-down db-wait db-recreate prod-dump restore-local prod-to-local

help:
	@echo "Targets:"
	@echo "  make db-up                # Levanta Postgres local con docker compose"
	@echo "  make db-down              # Baja Postgres local"
	@echo "  make db-wait              # Espera a que Postgres local responda"
	@echo "  make check-pg-tools       # Verifica pg_dump/pg_restore/dropdb/createdb"
	@echo "  make prod-dump            # Genera dump de prod (requiere vars PROD_*)"
	@echo "  make db-recreate          # Re-crea DB local vacia"
	@echo "  make restore-local        # Restaura DUMP_FILE en DB local"
	@echo "  make prod-to-local        # Dump prod + recreate local + restore"
	@echo ""
	@echo "Variables de ejemplo:"
	@echo "  PROD_HOST=... PROD_DB=... PROD_USER=... PROD_PASSWORD=..."
	@echo "  LOCAL_HOST=127.0.0.1 LOCAL_PORT=5433 LOCAL_DB=unbox-development LOCAL_USER=admin LOCAL_PASSWORD=password"
	@echo "  DUMP_FILE=sql/manual/prod_unbox.dump"

check-pg-tools:
	@command -v pg_dump >/dev/null || (echo "Missing pg_dump. Install PostgreSQL client tools."; exit 1)
	@command -v pg_restore >/dev/null || (echo "Missing pg_restore. Install PostgreSQL client tools."; exit 1)
	@command -v dropdb >/dev/null || (echo "Missing dropdb. Install PostgreSQL client tools."; exit 1)
	@command -v createdb >/dev/null || (echo "Missing createdb. Install PostgreSQL client tools."; exit 1)

db-up:
	@docker compose up -d db

db-down:
	@docker compose down

db-wait:
	@echo "Waiting for local Postgres..."
	@until docker compose exec -T db pg_isready -U "$(LOCAL_USER)" -d "$(LOCAL_DB)" >/dev/null 2>&1; do sleep 1; done
	@echo "Local Postgres is ready."

db-recreate: check-pg-tools db-up db-wait
	@echo "Recreating local database $(LOCAL_DB)..."
	@PGPASSWORD="$(LOCAL_PASSWORD)" dropdb -h "$(LOCAL_HOST)" -p "$(LOCAL_PORT)" -U "$(LOCAL_USER)" --if-exists "$(LOCAL_DB)"
	@PGPASSWORD="$(LOCAL_PASSWORD)" createdb -h "$(LOCAL_HOST)" -p "$(LOCAL_PORT)" -U "$(LOCAL_USER)" "$(LOCAL_DB)"
	@echo "Local database recreated."

prod-dump: check-pg-tools
	@[ -n "$(PROD_HOST)" ] || (echo "Missing PROD_HOST"; exit 1)
	@[ -n "$(PROD_DB)" ] || (echo "Missing PROD_DB"; exit 1)
	@[ -n "$(PROD_USER)" ] || (echo "Missing PROD_USER"; exit 1)
	@[ -n "$(PROD_PASSWORD)" ] || (echo "Missing PROD_PASSWORD"; exit 1)
	@mkdir -p "$(dir $(DUMP_FILE))"
	@echo "Creating dump at $(DUMP_FILE)..."
	@PGPASSWORD="$(PROD_PASSWORD)" pg_dump \
		-h "$(PROD_HOST)" \
		-p "$(PROD_PORT)" \
		-U "$(PROD_USER)" \
		-d "$(PROD_DB)" \
		-F c \
		-f "$(DUMP_FILE)"
	@echo "Dump created: $(DUMP_FILE)"

restore-local: check-pg-tools db-up db-wait
	@test -f "$(DUMP_FILE)" || (echo "Dump file not found: $(DUMP_FILE)"; exit 1)
	@echo "Restoring $(DUMP_FILE) into local DB $(LOCAL_DB)..."
	@PGPASSWORD="$(LOCAL_PASSWORD)" pg_restore \
		-h "$(LOCAL_HOST)" \
		-p "$(LOCAL_PORT)" \
		-U "$(LOCAL_USER)" \
		-d "$(LOCAL_DB)" \
		--no-owner \
		--no-privileges \
		"$(DUMP_FILE)"
	@echo "Restore completed."

prod-to-local: prod-dump db-recreate restore-local
	@echo "Prod clone finished into local DB $(LOCAL_DB)."
