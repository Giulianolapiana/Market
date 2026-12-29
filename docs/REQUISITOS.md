# Requisitos (historias de usuario)

> Formato: historia → criterios de aceptación (Dado / Cuando / Entonces). **Cada criterio = al menos un test.**
> IDs estables: los tests y commits los referencian (`test_hu03_...`).

## Épica A — Productos y lector

### HU-01 · Buscar producto escaneando
Como cajero o repositor, quiero escanear un código y ver el producto al instante.
- Dado un código existente, cuando lo escaneo, entonces veo nombre, precio y stock actual en < 300 ms.
- Dado un código EAN-13/EAN-8/UPC-A con dígito verificador inválido, entonces se muestra "código inválido" y no se busca.
- Dado un código que no existe, entonces se ofrece **alta rápida** (HU-02) a dueño y repositor; el cajero ve "producto no registrado".
- El campo de escaneo recupera el foco solo después de cada operación (no hace falta tocar el mouse).

### HU-02 · Alta rápida de producto
Como repositor, quiero dar de alta un producto desconocido sin salir de la pantalla de carga.
- El formulario aparece con el código ya cargado y pide: nombre, precio de venta, stock mínimo (por defecto 5) y categoría (opcional).
- No puede haber dos productos activos con el mismo código (error claro si pasa).
- Al guardar, vuelve al flujo en el que estaba, con el producto seleccionado.

### HU-03 · ABM de productos
Como dueño, quiero crear, editar, desactivar y buscar productos.
- Búsqueda por nombre (parcial, sin importar acentos) o por código.
- Desactivar no borra: el producto deja de aparecer en ventas pero conserva su historial.
- Un producto puede tener **varios códigos** (por ejemplo cuando cambia el envase).
- Productos sin código de fábrica: el sistema genera un código interno imprimible (prefijo `2`, EAN-13 válido).

## Épica B — Stock

### HU-04 · Cargar stock (recepción de mercadería)
Como repositor, quiero escanear la mercadería que llega y cargar cantidades.
- Escaneo → cantidad (por defecto 1; escanear el mismo producto otra vez suma 1) → se arma una lista de recepción.
- Puedo editar cantidades y quitar líneas antes de confirmar.
- Al confirmar, se crea **un movimiento ENTRADA por línea** en una sola transacción. Si falla una, no se guarda ninguna.
- Opcional: proveedor y número de remito.

### HU-05 · Venta rápida
Como cajero, quiero escanear productos y confirmar la venta para que el stock baje.
- Escaneo → se agrega al ticket (repetir suma cantidad) → muestra total.
- Confirmar crea movimientos VENTA y descuenta stock en una transacción.
- Si la venta dejaría stock negativo: **se permite** pero se marca el movimiento con `stock_negativo=true` y aparece en el panel del dueño (en la góndola puede haber mercadería no cargada). Configurable para bloquear.
- Se puede anular una venta del mismo día (crea movimientos inversos, no borra).

### HU-06 · Ajustes y mermas
Como repositor o dueño, quiero corregir el stock con un motivo.
- Tipos: AJUSTE (conteo físico: se ingresa la cantidad real y el sistema calcula la diferencia) y MERMA (vencido, roto, robo).
- El motivo es obligatorio. Queda registrado quién lo hizo y cuándo.

### HU-07 · Historial de movimientos
Como dueño, quiero ver todos los movimientos filtrando por producto, tipo, usuario y fechas.
- Paginado. Exportable a CSV.
- Ningún movimiento se edita ni se borra (solo se compensa con otro).

## Épica C — Alertas

### HU-08 · Configurar stock mínimo
Como dueño, quiero definir el stock mínimo de cada producto (y uno por defecto por categoría).

### HU-09 · Aviso inmediato por email
Como dueño, quiero recibir un email cuando un producto llega a su stock mínimo.
- Se dispara cuando el stock **cruza** el umbral (pasa de `> mínimo` a `<= mínimo`), no en cada venta posterior.
- Un solo aviso por producto hasta que se repone (stock vuelve a `> mínimo`); ahí se rearma.
- Si varios productos cruzan en < 5 minutos, van **agrupados** en un solo email.
- El email trae: producto, código, stock actual, mínimo, últimas ventas de 7 días y proveedor si existe.
- Si el envío falla, se reintenta con backoff y queda visible en el panel ("alertas pendientes").

### HU-10 · Resumen diario
Como dueño, quiero un email diario (hora configurable, por defecto 08:00) con todos los productos en stock bajo o sin stock.
- Si no hay ninguno, no se envía (o se envía "todo OK", configurable).

### HU-11 · Panel de stock bajo
Como dueño o repositor, quiero una pantalla con los productos en stock bajo, ordenados por urgencia (sin stock → más vendidos primero).

## Épica D — Respaldo en Google Sheets

### HU-12 · Sincronización automática
Como dueño, quiero que la planilla de Google refleje el sistema en menos de 1 minuto.
- Pestañas: `Productos` (una fila por producto, se actualiza), `Movimientos` (se agregan filas), `Stock bajo` (se reescribe), `Resumen` (totales y última sincronización).
- Si Google no responde o hay límite de cuota, **el sistema sigue funcionando** y la sincronización se pone al día sola después.
- Ver en el panel: última sincronización OK, eventos pendientes y último error.

### HU-13 · Reconciliación nocturna
Como dueño, quiero que cada noche la planilla se regenere completa desde la base, para corregir cualquier diferencia (por ejemplo, si alguien editó la planilla a mano).

### HU-14 · Configuración de Sheets
Como dueño, quiero pegar el link de la planilla, probar la conexión y ver con qué cuenta compartirla.

## Épica E — Usuarios y seguridad

### HU-15 · Login y roles
- Login con usuario y contraseña (hash bcrypt/argon2). JWT con expiración.
- Permisos por rol según VISION.md. El backend valida siempre (no solo se ocultan botones).
- Cajero: login rápido con PIN de 4 a 6 dígitos en la PC de caja (opcional).

## Requisitos no funcionales
- **Rendimiento:** escaneo → respuesta < 300 ms en la red local.
- **Consistencia:** el stock nunca se calcula distinto de la suma de movimientos (test de invariante).
- **Concurrencia:** dos cajas vendiendo el mismo producto a la vez no pierden movimientos.
- **Disponibilidad:** caída de internet o de Google no frena ventas ni cargas.
- **Backups:** `pg_dump` diario + Sheets. Restauración probada una vez por mes.
- **Seguridad:** secretos solo en `.env`. Credenciales de Google y SMTP nunca en el repo.
- **Usabilidad:** se puede operar todo con lector + teclado. Botones grandes para pantalla táctil.
