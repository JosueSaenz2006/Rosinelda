import fs from 'node:fs'
import path from 'node:path'
import type { Client } from '@libsql/client'

const DIR = path.join(process.cwd(), 'src/server/db/migrations')

/** Aplica en orden los .sql pendientes. Cada archivo corre una sola vez (tabla __migrations). */
export async function runMigrations(client: Client, dir = DIR): Promise<string[]> {
  await client.execute('CREATE TABLE IF NOT EXISTS __migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)')
  const done = new Set((await client.execute('SELECT name FROM __migrations')).rows.map((r) => String(r.name)))
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  const applied: string[] = []
  for (const file of files) {
    if (done.has(file)) continue
    const sql = fs.readFileSync(path.join(dir, file), 'utf8')
    await client.executeMultiple(sql)
    await client.execute({ sql: 'INSERT INTO __migrations (name, applied_at) VALUES (?, ?)', args: [file, Date.now()] })
    applied.push(file)
  }
  return applied
}
