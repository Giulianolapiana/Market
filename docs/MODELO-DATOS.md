# Modelo de datos

```mermaid
erDiagram
  usuarios ||--o{ movimientos_stock : registra
  categorias ||--o{ productos : agrupa
  proveedores ||--o{ productos : provee
  productos ||--o{ codigos_barra : tiene
  productos ||--o{ movimientos_stock : afecta
  operaciones ||--o{ movimientos_stock : agrupa
  productos ||--o| sheets_filas : mapea
```

## Tablas

### usuarios
| Campo | Tipo | Notas |
|---|---|---|
| id | serial PK | |
| nombre | text | |
| username | text unique | |
| password_hash | text | argon2/bcrypt |
| pin_hash | text null | login rápido de caja |
| rol | enum `DUENO`, `REPOSITOR`, `CAJERO` | |
| activo | bool | |

### categorias
`id`, `nombre` (unique), `stock_minimo_default` int null.

### proveedores
`id`, `nombre`, `telefono` null, `email` null.

### productos
| Campo | Tipo | Notas |
|---|---|---|
| id | serial PK | |
| nombre | text | índice trigram/unaccent para búsqueda |
| categoria_id | FK null | |
| proveedor_id | FK null | |
| precio_venta | numeric(12,2) | **nunca float** |
| costo | numeric(12,2) null | |
| unidad | enum `UNIDAD` (MVP) | `KG` en fase de pesables |
| stock_actual | integer | caché = suma de movimientos (invariante con test) |
| stock_minimo | integer default 5 | |
| alerta_activa | bool default false | true desde que cruzó el mínimo hasta que se repone |
| activo | bool default true | baja lógica |
| creado_en / actualizado_en | timestamptz | |

### codigos_barra
| Campo | Tipo | Notas |
|---|---|---|
| codigo | text PK | normalizado (sin espacios), validado EAN-8/EAN-13/UPC-A, o interno |
| producto_id | FK | un producto puede tener varios códigos |
| interno | bool | generado por el sistema (prefijo 2) |

### operaciones
Agrupa movimientos de una misma acción (una venta, una recepción, un conteo).
`id`, `tipo` (`VENTA`, `RECEPCION`, `AJUSTE`, `MERMA`, `ANULACION`), `usuario_id`, `proveedor_id` null, `remito` null, `total` numeric null, `anula_operacion_id` null, `creado_en`.

### movimientos_stock (inmutable: nunca UPDATE ni DELETE)
| Campo | Tipo | Notas |
|---|---|---|
| id | bigserial PK | |
| operacion_id | FK | |
| producto_id | FK | índice (producto_id, creado_en) |
| tipo | enum `ENTRADA`, `VENTA`, `AJUSTE`, `MERMA`, `ANULACION` | |
| cantidad | integer | **con signo**: + entra, − sale |
| stock_resultante | integer | stock después del movimiento (auditoría) |
| precio_unitario | numeric(12,2) null | en ventas |
| motivo | text null | obligatorio en AJUSTE y MERMA |
| stock_negativo | bool default false | la venta dejó stock < 0 |
| usuario_id | FK | |
| creado_en | timestamptz | |

### outbox (cola de eventos para el worker)
| Campo | Tipo | Notas |
|---|---|---|
| id | bigserial PK | |
| tipo | text | `ALERTA_STOCK_BAJO`, `SYNC_PRODUCTO`, `SYNC_MOVIMIENTO`, `RESUMEN_DIARIO`, `RECONCILIAR_SHEETS` |
| payload | jsonb | |
| estado | enum `PENDIENTE`, `PROCESANDO`, `OK`, `FALLIDO` | índice parcial donde estado = PENDIENTE |
| intentos | int default 0 | |
| proximo_intento | timestamptz | para backoff |
| ultimo_error | text null | |
| creado_en / procesado_en | timestamptz | |

### sheets_filas
`producto_id` PK/FK, `fila` int: número de fila en la pestaña Productos.

### configuracion (clave/valor)
`clave` PK, `valor` jsonb. Claves: `emails_alerta` (lista), `hora_resumen` ("08:00"), `resumen_si_vacio` (bool), `bloquear_stock_negativo` (bool), `sheets_spreadsheet_id`, `zona_horaria` ("America/Argentina/Mendoza").

## Invariantes (cada uno con su test)
1. `productos.stock_actual == SUM(movimientos_stock.cantidad)` para cada producto.
2. `movimientos_stock` solo admite INSERT (trigger o permisos de BD que impidan UPDATE/DELETE).
3. Un código de barras pertenece a un solo producto.
4. `alerta_activa == (stock_actual <= stock_minimo)`, salvo justo después de cambiar el mínimo (se recalcula en ese momento).
5. Todo movimiento de AJUSTE o MERMA tiene `motivo`.
