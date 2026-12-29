@AGENTS.md

## Específico de Claude Code
- Memoria global: leé `~/cerebro/INDICE.md` y la tarjeta de este proyecto antes de tareas no triviales.
- Flujo por defecto para features: `/nueva-feature`. Antes de que el usuario commitee: `/revisar-cambio`.
- Para tareas grandes, el usuario arranca con `claude --agent orchestrator`.
- Para cambios de una línea o preguntas, no lances subagentes: resolvelo directo.
