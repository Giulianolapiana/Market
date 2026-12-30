# Roadmap

> Cada ítem es una corrida de `/nueva-feature` y termina con `/revisar-cambio` + commit. Hacelos en orden: cada uno se apoya en el anterior.

## Fase 0 — Base (1 semana)
- [ ] F0.1 Esqueleto: docker-compose (db, api, worker, web), FastAPI con `/health`, React con Vite, CI local (pytest + ruff + mypy / lint + tsc)
- [ ] F0.2 Alembic + modelos: usuarios, categorias, proveedores, productos, codigos_barra + endpoint `/ready` que verifique la conexión a la base (`/health` queda solo como chequeo de vida)
- [ ] F0.3 Auth JWT + roles + seed del usuario dueño (HU-15)
- [ ] F0.4 Generación de openapi.json + cliente TS

## Fase 1 — Productos y lector (1 semana)
- [ ] F1.1 Validación EAN/UPC + generación de códigos internos (`integrations/barcode.py`) con tests exhaustivos
- [ ] F1.2 ABM de productos + múltiples códigos + búsqueda sin acentos (HU-03)
- [ ] F1.3 Hook `useBarcodeScanner` + pantalla de búsqueda por escaneo (HU-01)
- [ ] F1.4 Alta rápida desde el escaneo (HU-02)

## Fase 2 — Stock (1–2 semanas)
- [ ] F2.1 Operaciones + movimientos + `StockService` transaccional con `FOR UPDATE` (+ test de invariante y de concurrencia)
- [ ] F2.2 Carga de stock / recepción (HU-04)
- [ ] F2.3 Venta rápida + anulación (HU-05)
- [ ] F2.4 Ajustes por conteo y mermas (HU-06)
- [ ] F2.5 Historial de movimientos + CSV (HU-07)

## Fase 3 — Alertas (1 semana)
- [ ] F3.1 Tabla outbox + worker con `SKIP LOCKED`, reintentos y backoff + logs en JSON en api y worker (ARQUITECTURA)
- [ ] F3.2 Detección de cruce de umbral + rearme (en `StockService`) (HU-08, HU-09)
- [ ] F3.3 Envío de email agrupado + email de prueba (HU-09)
- [ ] F3.4 Resumen diario (HU-10) + panel de stock bajo (HU-11)

## Fase 4 — Google Sheets (1 semana)
- [ ] F4.1 Cliente Sheets con backoff para 429 + creación de pestañas y encabezados (antes: bloquear `credentials.json` y `client_secret*.json` en `guard.mjs` y `.gitignore`)
- [ ] F4.2 Sync incremental por lotes (HU-12)
- [ ] F4.3 Reconciliación nocturna (HU-13)
- [ ] F4.4 Pantalla de configuración y salud de la sync (HU-14)

## Fase 5 — Producción en el local
- [ ] F5.1 Backup `pg_dump` diario a Drive + prueba de restauración + RUNBOOK.md
- [ ] F5.2 Instalación en la PC del local, lector configurado, carga inicial de productos (importación CSV)
- [ ] F5.3 Capacitación + 2 semanas de uso real → ajustar umbrales
- [ ] F5.4 Sentry (base para la Software Factory)

## Después del MVP
- Importar productos desde una pestaña de Sheets · Pesables con código de balanza · Reportes de rotación y sugerencia de compra · Facturación electrónica · Multi-sucursal
