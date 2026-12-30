---
name: convenciones-frontend
description: Convenciones de frontend React/TypeScript de Giuliano. Cargar al crear o modificar componentes, hooks, stores o llamadas a la API.
user-invocable: false
paths: ["frontend/**", "**/*.tsx", "**/*.ts"]
---
# Convenciones frontend (React + TS)

## Estructura
```
frontend/src/
├── api/          ← cliente generado desde openapi (no se edita a mano)
├── features/<x>/ ← componentes, hooks y tipos de cada feature juntos
├── components/   ← UI compartida
├── stores/       ← Zustand: solo estado de cliente (UI, sesión)
└── lib/          ← utilidades
```

## Reglas
- **Estado del servidor con TanStack Query**, estado de cliente con Zustand. No duplicar datos del servidor en Zustand.
- Query keys centralizadas por feature (`featureKeys.list(...)`).
- Nada de `any`. Los tipos de la API salen del cliente generado.
- Componentes chicos. La lógica va en hooks (`useXxx`), no en el JSX.
- Formularios: validación en el cliente con el mismo criterio que el backend.
- Textos de la UI en español; código en inglés.
- Verificar con `pnpm lint && pnpm exec tsc --noEmit && pnpm test`.
