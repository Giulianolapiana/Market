# Arquitectura

## Vista general
```mermaid
flowchart LR
  L[Lector USB<br/>modo teclado] --> F
  C[Cámara del celular<br/>opcional] --> F
  F[Frontend React PWA<br/>caja · tablet · celular] -- REST/JSON --> A[API FastAPI]
  A --> DB[(PostgreSQL<br/>fuente de verdad)]
  W[Worker<br/>mismo código, otro proceso] --> DB
  W -- SMTP --> M[Email del dueño]
  W -- Sheets API --> GS[Google Sheets<br/>respaldo]
  B[pg_dump diario] --> DB
```

**Principio:** PostgreSQL es la única fuente de verdad. Email y Sheets son **efectos secundarios asincrónicos**: si fallan, no rompen la operación del local.

## Componentes
| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | React + TS + Vite, TanStack Query, Zustand, PWA | Pantallas de venta, carga, productos, alertas y config. Captura del lector |
| API | FastAPI + SQLAlchemy 2 + Alembic | Reglas de negocio, transacciones de stock, auth/RBAC |
| Worker | Python (mismo paquete `app`), loop + scheduler | Procesa el outbox: emails, sync a Sheets, resumen diario, reconciliación nocturna |
| Base de datos | PostgreSQL 16 | Datos + cola de eventos (tabla `outbox`) |
| Deploy | Docker Compose (`db`, `api`, `worker`, `web`) | Ver DECISIONES #7 |

## Estructura del repo
```
minimarket/
├── AGENTS.md · CLAUDE.md · docs/ · .claude/
├── backend/
│   ├── app/
│   │   ├── api/routes/        productos, stock, ventas, alertas, auth, config
│   │   ├── services/          stock_service, alerta_service, sync_service…
│   │   ├── repositories/
│   │   ├── models/ · schemas/
│   │   ├── integrations/      email.py, sheets.py, barcode.py (validación EAN)
│   │   ├── worker/            main.py (loop), handlers por tipo de evento
│   │   └── core/              config, security, uow, deps
│   ├── alembic/
│   └── tests/
├── frontend/src/
│   ├── features/ venta · carga · productos · alertas · movimientos · config
│   ├── hooks/useBarcodeScanner.ts
│   └── api/ (cliente generado desde openapi)
└── docker-compose.yml
```

## Flujos clave

### 1. Escaneo (lector USB)
```mermaid
sequenceDiagram
  participant L as Lector
  participant F as Frontend
  participant A as API
  L->>F: teclea "7790001234567" + Enter (en ~30 ms)
  F->>F: useBarcodeScanner detecta ráfaga rápida terminada en Enter
  F->>F: valida dígito verificador
  F->>A: GET /productos/by-barcode/7790001234567
  A-->>F: producto | 404
  F->>F: agrega a ticket/recepción, o abre alta rápida
```

### 2. Movimiento de stock (venta, carga, ajuste): todo en UNA transacción
1. `SELECT ... FOR UPDATE` de los productos involucrados (ordenados por id para evitar deadlocks).
2. Insert de `movimientos_stock` (cantidad con signo).
3. Update de `productos.stock_actual`.
4. Si `stock_anterior > minimo` y `stock_nuevo <= minimo` → insert en `outbox` (`ALERTA_STOCK_BAJO`) y marca `alerta_activa = true`.
5. Si `stock_nuevo > minimo` y `alerta_activa` → `alerta_activa = false` (se rearma).
6. Insert en `outbox` (`SYNC_MOVIMIENTO`, `SYNC_PRODUCTO`).
7. Commit. **Si algo falla, no queda nada a medias: ni stock, ni alerta, ni sync.**

### 3. Outbox → Worker (patrón Transactional Outbox)
```mermaid
flowchart TB
  T[Transacción de negocio] -->|mismo commit| O[(outbox)]
  W[Worker cada 5 s] -->|SELECT ... FOR UPDATE SKIP LOCKED| O
  W --> E{tipo}
  E -->|ALERTA_STOCK_BAJO| G[agrupa 5 min → email]
  E -->|SYNC_*| S[junta un lote cada 30 s → 1 a 3 llamadas a Sheets]
  G & S -->|OK| D[marca procesado]
  G & S -->|error| R[reintento con backoff exponencial, máx. 10 → estado FALLIDO visible en panel]
```

### 4. Sincronización con Sheets
- **Incremental (cada ~30 s):** junta los eventos pendientes y hace **un** `values.batchUpdate` (filas de Productos que cambiaron) + **un** `values.append` (movimientos nuevos) + reescritura de `Stock bajo`. Es decir, de 1 a 3 requests por lote, sin importar cuántas ventas hubo.
- **Nocturna (03:00):** reescritura completa de todas las pestañas desde la BD (corrige ediciones manuales o diferencias).
- Mapeo `producto_id → número de fila` guardado en la tabla `sheets_filas` para actualizar sin buscar.
- Detalle en INTEGRACIONES.md.

## Seguridad
- JWT (access 8 h para turnos de caja), roles DUENO / REPOSITOR / CAJERO con dependencias de FastAPI.
- Credenciales de la service account de Google y del SMTP en `.env` / secrets de Docker, nunca en el repo.
- CORS restringido al origen del frontend.
- Auditoría: cada movimiento guarda `usuario_id`.

## Observabilidad
- Logs estructurados (JSON) en api y worker.
- Panel "Salud del sistema": última sync OK, eventos pendientes/fallidos, último email enviado, último backup.
- (Fase 2) Sentry en api, worker y frontend → base para la Software Factory.
