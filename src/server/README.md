# src/server/ · Todo lo que solo corre en el servidor

Cada archivo de aquí empieza con `import 'server-only'`.

| Carpeta | Contenido |
|---|---|
| `db/` | Cliente libSQL, esquema Drizzle, migraciones |
| `auth/` | Sesión JWT, hash de contraseñas, `requireRole` |
| `services/` | Reglas de negocio. Único lugar donde se escribe en la BD |
| `errors.ts` | `ApiError(status, code, message, details)` y `toErrorResponse()` |
