import { createClient, type Client } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'
import * as schema from './schema'

// Un solo cliente por proceso (las funciones de Vercel reutilizan el módulo entre peticiones).
const globalForDb = globalThis as unknown as { __rsClient?: Client; __rsDb?: LibSQLDatabase<typeof schema> }

export function getClient(): Client {
  if (!globalForDb.__rsClient) {
    const url = process.env.TURSO_DATABASE_URL
    if (!url) throw new Error('Falta TURSO_DATABASE_URL (ver .env.example)')
    globalForDb.__rsClient = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  }
  return globalForDb.__rsClient
}

export function getDb(): LibSQLDatabase<typeof schema> {
  if (!globalForDb.__rsDb) globalForDb.__rsDb = drizzle(getClient(), { schema })
  return globalForDb.__rsDb
}

/** Solo para tests: inyecta un cliente (por ejemplo `file:` temporal). */
export function setClientForTests(client: Client) {
  globalForDb.__rsClient = client
  globalForDb.__rsDb = drizzle(client, { schema })
}

export { schema }
