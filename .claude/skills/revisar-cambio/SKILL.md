---
name: revisar-cambio
description: Puerta antes del commit (RDD). Congela el diff, corre checks, revisa según el riesgo y emite un recibo que autoriza commitear ese diff exacto.
disable-model-invocation: true
allowed-tools: Bash(git diff *) Bash(git status *) Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/recibo.py" *) Read Grep Glob
---
# Revisar cambio (Receipt Driven Development)

1. **Congelar**: corré `python3 "${CLAUDE_SKILL_DIR}/scripts/recibo.py" fingerprint`. Anotá el hash.
2. **Checks deterministas** (no gastan tokens): tests, lint y tipos de AGENTS.md. Si algo falla, frená y reportá la evidencia. No hay recibo.
3. **Nivel de riesgo** según el diff:
   - **0, trivial** (docs, textos, menos de 20 líneas sin lógica): sin revisor.
   - **1, normal**: 1 `reviewer`.
   - **4, crítico** (auth, pagos, datos, migraciones, más de 150 líneas): 4 `reviewer` en paralelo con un foco cada uno: lógica, seguridad, casos borde, consistencia con DECISIONES.md. Sugerí además pasar el diff por un modelo de otro proveedor (Codex) para seguridad.
4. **Un solo fix**: si hay hallazgos con causa → efecto, aplicá UN arreglo de 120 líneas como máximo y volvé al paso 1 (el hash cambia).
5. **Recibo**: con checks en verde y veredicto LISTO, corré `python3 "${CLAUDE_SKILL_DIR}/scripts/recibo.py" emitir "<resumen>"`.
6. Decile al usuario que ya puede commitear. **Vos no commiteás.**
