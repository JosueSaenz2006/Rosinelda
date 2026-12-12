import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { setClientForTests } from '@/server/db/client'
import { runMigrations } from '@/server/db/migrate'

export type Fixture = { client: Client; adminId: string; cajeroId: string; ids: Record<string, string> }

/** BD libSQL real en un archivo temporal, con el esquema de producción y un catálogo mínimo. */
export async function makeDb(): Promise<Fixture> {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rosinelda-')), 'test.db')
  const client = createClient({ url: `file:${file}` })
  await client.execute('PRAGMA foreign_keys = ON')
  await runMigrations(client, path.join(process.cwd(), 'src/server/db/migrations'))
  setClientForTests(client)
  const now = Date.now()
  const ids = {
    cat: 'cat-copas', copa: 'prod-copa', latte: 'prod-latte', inactivo: 'prod-inactivo',
    vainilla: 'sup-vainilla', crema: 'sup-crema', leche: 'sup-leche', vaso: 'sup-vaso',
  }
  await client.batch(
    [
      { sql: "INSERT INTO users VALUES ('u-admin','Admin','admin@t.ec','x','admin',1,?)", args: [now] },
      { sql: "INSERT INTO users VALUES ('u-cajero','Cajero','cajero@t.ec','x','cajero',1,?)", args: [now] },
      { sql: "INSERT INTO settings VALUES ('iva_rate_bp','1500',?)", args: [now] },
      { sql: "INSERT INTO categories VALUES (?, 'Copas', 'copas', 1)", args: [ids.cat] },
      { sql: "INSERT INTO products (id, category_id, name, slug, price_cents, active, featured, created_at, updated_at) VALUES (?, ?, 'Copa Rosinelda', 'copa-rosinelda', 450, 1, 1, ?, ?)", args: [ids.copa, ids.cat, now, now] },
      { sql: "INSERT INTO products (id, category_id, name, slug, price_cents, active, featured, created_at, updated_at) VALUES (?, ?, 'Latte frío', 'latte-frio', 250, 1, 0, ?, ?)", args: [ids.latte, ids.cat, now, now] },
      { sql: "INSERT INTO products (id, category_id, name, slug, price_cents, active, featured, created_at, updated_at) VALUES (?, ?, 'Copa vieja', 'copa-vieja', 300, 0, 0, ?, ?)", args: [ids.inactivo, ids.cat, now, now] },
      { sql: "INSERT INTO supplies VALUES (?, 'Helado de vainilla', 'g', 5000, 1000, 1, ?)", args: [ids.vainilla, now] },
      { sql: "INSERT INTO supplies VALUES (?, 'Crema batida', 'ml', 2000, 500, 1, ?)", args: [ids.crema, now] },
      { sql: "INSERT INTO supplies VALUES (?, 'Leche', 'ml', 10000, 2000, 1, ?)", args: [ids.leche, now] },
      { sql: "INSERT INTO supplies VALUES (?, 'Vaso de copa', 'unidad', 50, 10, 1, ?)", args: [ids.vaso, now] },
      { sql: 'INSERT INTO recipe_items VALUES (?, ?, 120)', args: [ids.copa, ids.vainilla] },
      { sql: 'INSERT INTO recipe_items VALUES (?, ?, 30)', args: [ids.copa, ids.crema] },
      { sql: 'INSERT INTO recipe_items VALUES (?, ?, 1)', args: [ids.copa, ids.vaso] },
      { sql: 'INSERT INTO recipe_items VALUES (?, ?, 200)', args: [ids.latte, ids.leche] },
      { sql: 'INSERT INTO recipe_items VALUES (?, ?, 10)', args: [ids.latte, ids.crema] },
    ],
    'write',
  )
  return { client, adminId: 'u-admin', cajeroId: 'u-cajero', ids }
}

export async function count(client: Client, table: string, where = '1=1', args: (string | number)[] = []) {
  const rs = await client.execute({ sql: `SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, args })
  return Number(rs.rows[0].n)
}

export async function stockOf(client: Client, id: string) {
  const rs = await client.execute({ sql: 'SELECT stock FROM supplies WHERE id = ?', args: [id] })
  return Number(rs.rows[0].stock)
}
