import 'server-only'
import type { InArgs, InStatement } from '@libsql/client'
import { getClient } from './client'

/** Ejecuta una consulta y devuelve las filas como objetos planos tipados. */
export async function all<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const rs = await getClient().execute({ sql, args })
  return rs.rows.map((r) => ({ ...r }) as unknown as T)
}

export async function one<T>(sql: string, args: InArgs = []): Promise<T | null> {
  const rows = await all<T>(sql, args)
  return rows[0] ?? null
}

export async function run(sql: string, args: InArgs = []) {
  return getClient().execute({ sql, args })
}

export function stmt(sql: string, args: InArgs = []): InStatement {
  return { sql, args }
}

export const newId = () => crypto.randomUUID()
