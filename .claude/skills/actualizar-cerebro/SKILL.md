---
name: actualizar-cerebro
description: Actualiza la tarjeta del proyecto en ~/cerebro al cerrar una sesión de trabajo o cuando cambia una decisión o el estado.
disable-model-invocation: true
---
# Actualizar cerebro

1. Abrí la tarjeta del proyecto (`~/cerebro/proyectos/<slug>.md`; buscala en `~/cerebro/INDICE.md`).
2. **Sobrescribí** "Estado actual" con 5 líneas como máximo: dónde quedó y cuál es el próximo paso. No acumules historial.
3. Si se tomó una decisión nueva, agregala en "Decisiones tomadas" y en `docs/DECISIONES.md` del repo.
4. Verificá que las "Rutas" sigan existiendo.
5. Actualizá la fecha `actualizado`.
6. Nunca guardes secretos, tokens ni contenido de `.env`.

Mostrale al usuario el diff de la tarjeta.
