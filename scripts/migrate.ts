// pnpm db:migrate — aplica las migraciones SQL pendientes sobre TURSO_DATABASE_URL.
import { createClient } from '@libsql/client'
import { runMigrations } from '../src/server/db/migrate'

const url = process.env.TURSO_DATABASE_URL ?? 'file:local.db'
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
runMigrations(client)
  .then((applied) => console.log(applied.length ? `Aplicadas: ${applied.join(', ')}` : 'La BD ya estaba al día'))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
