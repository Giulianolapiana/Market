# Visión

## Problema
En un minimarket el stock se controla "a ojo": los faltantes se descubren cuando el cliente pide algo y no hay, la reposición llega tarde y no hay un registro confiable de lo que entra y sale. Si se rompe la compu, se pierde todo.

## Solución
Una app web (funciona en la PC de caja, en una tablet o en el celular) que:
1. **Identifica productos con el lector de código de barras.** Se escanea y aparece el producto.
2. **Registra cada entrada y salida de stock** (compras al proveedor, ventas, ajustes, mermas), así el stock siempre está al día.
3. **Avisa por email** cuando un producto queda en el stock mínimo o por debajo.
4. **Respalda todo en Google Sheets** casi en tiempo real (≤ 1 minuto). El dueño lo puede ver desde cualquier lado y es una copia fuera del local.

## Usuarios
| Rol | Qué hace |
|---|---|
| **Dueño** (admin) | Todo: productos, precios, umbrales, usuarios, reportes, configuración de email y Sheets |
| **Cajero** | Registra ventas escaneando. Consulta stock y precio |
| **Repositor** | Carga la mercadería que llega (recepción) y hace ajustes y conteos |

## Alcance del MVP
- Login con roles.
- ABM de productos con código de barras, alta rápida al escanear un código desconocido.
- Carga de stock (recepción de mercadería) escaneando.
- Venta rápida: escanear → descontar stock (sin facturación fiscal).
- Ajustes y mermas con motivo obligatorio.
- Stock mínimo por producto. Email inmediato al cruzarlo + resumen diario.
- Respaldo sincronizado en Google Sheets (BD → Sheets).
- Historial de movimientos con filtros.

## Fuera del MVP (fases siguientes)
- Facturación electrónica (ARCA/AFIP) y medios de pago.
- Editar datos desde Google Sheets hacia el sistema (sincronización bidireccional) → ver DECISIONES #5.
- Productos pesables con código de balanza (EAN con peso embebido).
- Varias sucursales.
- Órdenes de compra automáticas a proveedores.
- Modo offline completo en caja.

## Criterio de éxito
- Escanear y registrar un producto lleva **menos de 2 segundos**.
- El stock del sistema coincide con un conteo físico (diferencia < 2 % en el primer mes).
- El dueño se entera de un faltante **antes** de que se agote.
- Si se pierde el servidor, los datos se pueden reconstruir desde Sheets y desde el backup diario.
