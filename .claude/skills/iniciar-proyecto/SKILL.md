---
name: iniciar-proyecto
description: Arranque de un proyecto nuevo. Completa AGENTS.md, docs/DECISIONES.md y crea la tarjeta en el cerebro. Usar una sola vez, al empezar.
disable-model-invocation: true
argument-hint: "[nombre del proyecto]"
---
# Iniciar proyecto: $ARGUMENTS

Objetivo: dejar el proyecto listo para que cualquier agente trabaje sin preguntar lo básico.

1. **Entrevista** (preguntá todo junto y esperá respuesta):
   - Qué problema resuelve y para quién (una línea)
   - Alcance del MVP: 3 a 5 funcionalidades, y qué queda afuera
   - Stack (proponé por defecto: FastAPI + PostgreSQL + React/TS + Docker Compose)
   - ¿Es pieza de portfolio? (si sí, la arquitectura tiene que ser defendible en una entrevista)
2. **Completar `AGENTS.md`**: reemplazá todos los `<...>`. Los comandos tienen que ser reales y ejecutables.
3. **Completar `docs/DECISIONES.md`**: base de datos, arquitectura, contrato de API, auth y deploy, cada una con su porqué.
4. **Esqueleto mínimo**: estructura de carpetas + 1 test que pase + comandos de AGENTS.md verificados corriéndolos.
5. **Cerebro**: creá `~/cerebro/proyectos/<slug>.md` desde `~/cerebro/plantillas/tarjeta-proyecto.md` y agregá su línea a `~/cerebro/INDICE.md`.
6. **Hitos**: proponé el MVP partido en features chicas, en orden, como checklist en `docs/ROADMAP.md`.

No hagas commit. Al final, mostrá un resumen y sugerí: `git init && git add . && git commit -m "chore: bootstrap"`.
