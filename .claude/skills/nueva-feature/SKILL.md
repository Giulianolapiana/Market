---
name: nueva-feature
description: Flujo para implementar una feature o arreglar un bug no trivial - explorar, planificar, tests primero, implementar, revisar.
argument-hint: "[descripción de la feature]"
---
# Nueva feature: $ARGUMENTS

Seguí estos pasos en orden. No saltees ninguno.

1. **Explorar** (subagente `explorer`): qué archivos y patrones toca esto. Resumen de 15 líneas como máximo.
2. **Mini-spec y plan**: en 10 líneas como máximo, comportamiento esperado, casos borde, archivos a tocar y riesgos. Si cambia la API, actualizar primero el contrato (openapi). **Esperá el OK del usuario.**
3. **Tests primero** (subagente `tester`): tests que describan la mini-spec. Verificá que fallan.
4. **Implementar** (subagente `implementer`): cambio mínimo hasta que pasen.
5. **Checks deterministas**: corré tests, lint y tipos (comandos de AGENTS.md). Si fallan, UN reintento acotado. Si siguen fallando, frenar y reportar con evidencia.
6. **Revisión** (subagente `reviewer`): pasale solo el objetivo y la lista de archivos.
7. **Cierre**: resumen + sugerir `/revisar-cambio` antes del commit.

Si la tarea es trivial (un cambio de una línea o un texto), saltá directo al paso 4 sin subagentes.
