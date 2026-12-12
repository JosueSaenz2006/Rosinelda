# src/server/db/

| Archivo | Contrato |
|---|---|
| `client.ts` | Exporta `libsql` (`createClient` con `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`) y `db = drizzle(libsql, { schema })`. Ejecuta `PRAGMA foreign_keys = ON`. Singleton por proceso |
| `schema.ts` | Traducción exacta de `docs/04-base-de-datos.md` con `sqliteTable`, `check()`, `uniqueIndex().where()` |
| `migrations/` | Generadas por drizzle-kit. Se suben al repo (sirven de evidencia del diseño) |
| `../../drizzle.config.ts` | En la raíz: `dialect: 'turso'`, `schema`, `out` |

El checkout y la anulación usan `libsql.batch([...], 'write')` con SQL parametrizado (no Drizzle) para controlar el orden exacto de las sentencias. El resto usa Drizzle.

Si cambias el esquema: actualiza primero `docs/04-base-de-datos.md`, luego `schema.ts`, luego `pnpm db:generate`.
