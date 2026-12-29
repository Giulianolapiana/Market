# Integraciones

## 1. Lector de código de barras

### Hardware recomendado
Lector **USB en modo HID (emulación de teclado)**, 1D/2D. No necesita drivers: el lector "tipea" el código y aprieta Enter. Configurar el sufijo **Enter (CR)** con las hojas de códigos de configuración del manual.

### Captura en el frontend: `useBarcodeScanner`
- Escucha `keydown` a nivel de ventana (o en un input con foco permanente en la pantalla de venta).
- Distingue lector vs. humano por velocidad: el lector manda caracteres cada < 50 ms; si la ráfaga tiene ≥ 6 caracteres y termina en Enter, es un escaneo.
- Ignora la captura si el foco está en otro input de texto (por ejemplo, el nombre en el alta rápida), salvo en el campo de código.
- Devuelve el código normalizado (trim, solo dígitos para EAN/UPC).
- Tests: simular ráfagas rápidas, tipeo lento y Enter suelto.

### Validación (backend `integrations/barcode.py` y espejo en frontend)
- EAN-13, EAN-8, UPC-A (12 → se normaliza a EAN-13 con 0 adelante): verificar dígito de control.
- Otros formatos (Code128 de productos internos o de proveedores): se aceptan sin dígito verificador.
- Códigos internos generados: EAN-13 con prefijo `2` + secuencia + dígito de control (rango reservado para uso interno, no choca con productos de fábrica).

### Cámara (opcional, para cargar stock con el celular)
- API `BarcodeDetector` del navegador cuando exista; si no, librería ZXing (`@zxing/browser`).
- Solo en las pantallas de carga y de búsqueda. La caja usa el lector USB.

## 2. Email (alertas)

### Envío
- **SMTP** configurable por `.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.
- Opción simple: Gmail con **contraseña de aplicación** (requiere verificación en 2 pasos en la cuenta). Opción más robusta: un proveedor transaccional (Resend, Brevo, etc.) por SMTP o API.
- Librería: `aiosmtplib` o `smtplib` en el worker (no en el request del usuario).

### Lógica
- Evento `ALERTA_STOCK_BAJO` en el outbox → el worker espera hasta 5 min juntando otros eventos del mismo tipo → **un email agrupado**.
- Plantilla HTML simple + versión texto. Asunto: `⚠️ Stock bajo: 3 productos — Minimarket`.
- Resumen diario: job a la `hora_resumen` en la zona horaria configurada.
- Reintentos: backoff exponencial (1, 2, 4… hasta 30 min), máximo 10 intentos → `FALLIDO` visible en el panel.
- Botón "Enviar email de prueba" en Configuración.

## 3. Google Sheets (respaldo sincronizado)

### Autenticación
- **Service account** de Google Cloud con la Sheets API habilitada.
- El JSON de credenciales va como secret (`GOOGLE_SERVICE_ACCOUNT_FILE`), **nunca en el repo**.
- El dueño comparte la planilla con el email de la service account como **Editor**. La pantalla de configuración muestra ese email para copiarlo.
- Librería: `gspread` (simple) o `google-api-python-client` (control fino de batch). Recomendado: `gspread` con `batch_update`.

### Estructura de la planilla
| Pestaña | Modo | Columnas |
|---|---|---|
| `Productos` | upsert por fila (mapa `sheets_filas`) | ID, Código(s), Nombre, Categoría, Proveedor, Precio, Stock, Mínimo, Estado (OK/BAJO/SIN STOCK), Actualizado |
| `Movimientos` | append | Fecha, Operación, Tipo, Código, Producto, Cantidad, Stock resultante, Usuario, Motivo |
| `Stock bajo` | reescritura completa | Producto, Código, Stock, Mínimo, Ventas 7 días, Proveedor |
| `Resumen` | reescritura | Total productos, en stock bajo, sin stock, última sincronización, eventos pendientes |

Fila 1 = encabezados, congelada. Formato condicional en Estado (rojo/amarillo/verde), aplicado una vez en la creación.

### Límites de la API y por qué se trabaja por lotes
- Cuota de la Sheets API: **300 requests de lectura y 300 de escritura por minuto por proyecto, 60 por minuto por usuario** (la service account cuenta como un usuario → **60 escrituras/min efectivas**).
- Si se pasa la cuota → HTTP 429 → **backoff exponencial con jitter**, hasta ~64 s.
- Por eso **nunca** se escribe una request por venta: el worker junta lo pendiente cada ~30 s y lo manda en 1 a 3 requests. Aun con 100 ventas por minuto, se usan ~6 requests/min.
- Payload por request ≤ 2 MB. Si la reconciliación nocturna lo supera, se parte en bloques.
- Los movimientos crecen siempre: cuando `Movimientos` pase ~200.000 filas, archivar por año en otra planilla (`Movimientos 2027`). Tarea anual.

### Garantías
- **La BD manda.** Si alguien edita la planilla a mano, la reconciliación nocturna lo pisa. (Se avisa en la fila 1 de cada pestaña: "Planilla de respaldo — no editar".)
- Si Google está caído: los eventos quedan `PENDIENTE` y se mandan cuando vuelve. El local sigue vendiendo.
- Idempotencia: actualizar la fila N con los mismos datos dos veces da el mismo resultado. En `Movimientos` se guarda el último `movimiento_id` sincronizado para no duplicar al reintentar un append.

### Fase 2 (opcional): cargar desde la planilla
Pestaña `Importar` donde el dueño pega productos (código, nombre, precio, mínimo). Botón "Importar" en el sistema → valida → crea o actualiza productos. Es explícito y validado, no una sincronización bidireccional automática (ver DECISIONES #5).

## 4. Backup de la base
- `pg_dump` diario a las 02:30 → archivo comprimido → copia a Google Drive (misma service account) o a un disco externo. Retención: 30 diarios + 12 mensuales.
- Prueba de restauración mensual documentada en `docs/RUNBOOK.md` (se crea en la fase de deploy).
