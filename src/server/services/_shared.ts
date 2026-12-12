import 'server-only'
import type { InStatement } from '@libsql/client'
import { getClient } from '@/server/db/client'

export { all, one, run, stmt, newId } from '@/server/db/sql'

export type Ctx = { userId: string; now: number }

/** Lote de escritura atómico (BEGIN IMMEDIATE … COMMIT; si una sentencia falla, revierte todo). */
export function getClientBatch(statements: InStatement[]) {
  return getClient().batch(statements, 'write')
}

export function readBatch(statements: InStatement[]) {
  return getClient().batch(statements, 'read')
}

export function rowsOf<T>(rs: { rows: unknown[] }): T[] {
  return rs.rows.map((r) => ({ ...(r as object) }) as T)
}

export function errMessage(err: unknown): string {
  if (err instanceof Error) return `${err.message} ${(err as { cause?: unknown }).cause ?? ''}`
  return String(err)
}
