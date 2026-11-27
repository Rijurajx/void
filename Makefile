.PHONY: help dev dev-web dev-api migrate test install

help:
	@echo "VOID Operating System — Command Center"
	@echo "  make install    Install web & api dependencies"
	@echo "  make dev        Run frontend and backend concurrently"
	@echo "  make dev-web    Run Next.js 15 frontend"
	@echo "  make dev-api    Run FastAPI backend"
	@echo "  make migrate    Run database migrations"
	@echo "  make test       Run all frontend & backend test suites"

install:
	pnpm install
	cd apps/api && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

dev:
	pnpm run dev

dev-web:
	pnpm run dev:web

dev-api:
	pnpm run dev:api

migrate:
	cd apps/api && .venv/bin/alembic upgrade head

test:
	cd apps/api && .venv/bin/pytest
	pnpm --filter @void/web test
