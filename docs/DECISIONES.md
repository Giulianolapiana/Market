# Decisiones de arquitectura (el "Brain" del proyecto)

> Los agentes las respetan siempre. Para cambiar una, se propone y se espera el OK; nunca se cambia en silencio.

| # | Fecha | Decisión | Por qué | Alternativas descartadas |
|---|---|---|---|---|
| 1 | 2026-12-18 | **PostgreSQL** es la única fuente de verdad | Transacciones, `FOR UPDATE`, integridad. Sheets no es una base de datos | Sheets como BD (sin transacciones, cuota de 60 escrituras/min, lento) · SQLite (concurrencia limitada con varias cajas) |
| 2 | 2026-12-18 | Stock como **libro de movimientos inmutable** + `stock_actual` cacheado, actualizados en la misma transacción | Auditoría completa, se puede reconstruir el stock y detectar robos o errores | Solo un campo `stock` (no hay historia ni forma de auditar) |
| 3 | 2026-12-18 | **Transactional Outbox** en Postgres + worker para email y Sheets | Si Google o el SMTP fallan, la venta no se cae; reintentos sin perder eventos; sin infraestructura extra | Llamar a Sheets o email dentro del request (lento y frágil) · Redis/Celery (más piezas para un minimarket) |
| 4 | 2026-12-18 | Sync a Sheets **por lotes cada ~30 s** + **reconciliación nocturna completa** | Respeta la cuota (60 escrituras/min por usuario) y cumple "sincronizado" con ≤ 1 min de retraso; la nocturna corrige cualquier desvío | Una request por movimiento (pasa la cuota en horas pico) |
| 5 | 2026-12-18 | Sincronización **unidireccional BD → Sheets** en el MVP | Evita conflictos (alguien edita la planilla mientras se vende) y datos inválidos | Bidireccional automática con Apps Script `onEdit` (conflictos, validación débil). Fase 2: importación explícita desde una pestaña |
| 6 | 2026-12-18 | Lector USB en **modo teclado (HID)** + hook `useBarcodeScanner` | Barato, sin drivers, funciona en cualquier navegador | Lectores seriales/drivers específicos · Solo cámara (lento en caja) |
| 7 | 2026-12-18 | Deploy **local en una PC del minimarket** con Docker Compose (ver PREGUNTAS #1) | Si se corta internet, se sigue vendiendo. Sheets y `pg_dump` a Drive dan la copia fuera del local | VPS (sin internet no hay sistema). Se revisa si el dueño quiere acceso remoto completo |
| 8 | 2026-12-18 | Stack: **FastAPI + SQLAlchemy 2 + Alembic / React + TS + TanStack Query + Zustand** (PWA) | Stack que domino (FoodStore), portfolio coherente | — |
| 9 | 2026-12-18 | Arquitectura backend: **Unit of Work + Repository**; services sin acceso directo a la sesión | Transacciones de stock explícitas y testeables | — |
| 10 | 2026-12-18 | Dinero en `numeric(12,2)` / `Decimal`; cantidades en `integer` | Sin errores de redondeo de float. Pesables (kg) se resuelven en su fase | — |
| 11 | 2026-12-18 | Venta con stock insuficiente: **se permite y se marca** (`stock_negativo`), configurable para bloquear | En un minimarket hay mercadería en góndola no cargada; bloquear la venta frena la caja | Bloquear siempre |
| 12 | 2026-12-18 | Alerta por **cruce de umbral** con rearme al reponer + agrupación de 5 min + resumen diario | Evita spam (un email por venta) sin perder avisos | Email en cada venta bajo el mínimo |
| 13 | 2026-12-18 | Contrato API: **openapi.json como fuente de verdad** y cliente TS generado | Igual que FoodStore: frontend y backend no divergen | Tipos escritos a mano |
| 14 | 2026-12-18 | Sin facturación fiscal en el MVP | Alcance acotado. Integrar ARCA/AFIP es un proyecto en sí mismo | — |
