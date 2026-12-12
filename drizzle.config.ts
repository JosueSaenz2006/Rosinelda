import { defineConfig } from 'drizzle-kit'

// Las migraciones de este proyecto se escriben a mano en SQL (src/server/db/migrations)
// para conservar los CHECK y los índices parciales tal como están en docs/04-base-de-datos.md.
// drizzle-kit queda disponible para inspección: `pnpm drizzle-kit studio`.
export default defineConfig({
  dialect: 'turso',
  schema: './src/server/db/schema.ts',
  out: './src/server/db/migrations',
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL ?? 'file:local.db',
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
})
