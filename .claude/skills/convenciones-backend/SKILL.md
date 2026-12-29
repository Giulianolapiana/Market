---
name: convenciones-backend
description: Convenciones de backend Python/FastAPI de Giuliano. Cargar al crear o modificar endpoints, servicios, repositorios, modelos o tests de backend.
user-invocable: false
paths: ["backend/**", "app/**", "**/*.py"]
---
# Convenciones backend (FastAPI)

## Estructura
```
backend/app/
├── api/routes/      ← routers delgados: validan, llaman al servicio y devuelven el schema
├── schemas/         ← Pydantic (entrada/salida); nunca devolver modelos ORM
├── services/        ← lógica de negocio; reciben un Unit of Work
├── repositories/    ← acceso a datos; un repo por agregado
├── models/          ← SQLAlchemy
├── core/            ← config (pydantic-settings), seguridad, dependencias
└── tests/           ← pytest; unit para services y integración para routes
```

## Reglas
- **Unit of Work + Repository**: los services no tocan la sesión directo. Commit/rollback solo en el UoW.
- Entidades con estados → **FSM explícita** (transiciones válidas en un solo lugar).
- Permisos con **RBAC** vía dependencias de FastAPI, no `if` sueltos en los endpoints.
- Dinero en enteros (centavos) o `Decimal`, **nunca float**.
- Config solo por variables de entorno (`pydantic-settings`). Nada hardcodeado.
- Errores de dominio como excepciones propias, mapeadas a HTTP en un solo handler.
- Contrato: si cambia un endpoint, se actualiza openapi y se regeneran los clientes.
- Tests: `pytest -q`. Fixtures de DB aisladas por test.
