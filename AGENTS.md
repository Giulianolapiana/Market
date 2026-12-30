# AGENTS.md — Reglas del proyecto

## Proyecto
- Nombre: Minimarket Stock
- Qué es: control de stock para minimarket con lector de código de barras, alertas de stock bajo por email y respaldo sincronizado en Google Sheets.
- Docs: empezá por `docs/README.md`. Requisitos con IDs en `docs/REQUISITOS.md` (HU-xx).
- Tarjeta del cerebro: `~/cerebro/proyectos/minimarket.md`

## Stack
- Backend: FastAPI + SQLAlchemy 2 + Alembic + Pytest
- Frontend: React + TypeScript + Vite + TanStack Query + Zustand (PWA)
- Base de datos: PostgreSQL 16  ← la única fuente de verdad (DECISIONES #1)
- Worker: mismo paquete `backend/app`, proceso aparte (`python -m app.worker.main`)
- Infra: Docker Compose (db, api, worker, web)

## Comandos
- Levantar: `docker compose up --build`
- Tests backend: `cd backend && uv run pytest -q`
- Lint/tipos backend: `cd backend && uv run ruff check . && uv run mypy app`
- Migraciones: `cd backend && uv run alembic revision --autogenerate -m "<msg>" && uv run alembic upgrade head`
- Tests frontend: `cd frontend && pnpm test`
- Lint/tipos frontend: `cd frontend && pnpm lint && pnpm exec tsc --noEmit`
- Cliente API: `cd frontend && pnpm gen:api` (desde openapi.json)

## Reglas del dominio (no negociables)
- Todo cambio de stock pasa por `StockService` en UNA transacción: movimiento + stock_actual + outbox.
- `movimientos_stock` es inmutable: nunca UPDATE ni DELETE; se corrige con un movimiento compensatorio.
- Nunca llamar a Google Sheets ni al SMTP dentro de un request: se encola en `outbox` y lo procesa el worker.
- Dinero en Decimal/numeric, nunca float.
- Nombrar tests con el ID del requisito: `test_hu05_venta_descuenta_stock`.

## Reglas generales
- Código en inglés; textos de UI en español.
- Tests primero (TDD) para lógica de negocio.
- Respetar `docs/DECISIONES.md`. Si hay que cambiar una, se propone; no se cambia sin preguntar.
- Nunca hacer `git commit` ni `git push`.
- Nunca leer ni escribir `.env`, credenciales de Google ni del SMTP.
- Cambios chicos y enfocados.
