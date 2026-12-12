import 'server-only'
import { ApiError } from '@/server/errors'
import { all, one, run, newId, getClientBatch, errMessage, type Ctx } from './_shared'

export type SupplyRow = { id: string; name: string; unit: 'g' | 'ml' | 'unidad'; stock: number; min_stock: number; active: number; updated_at: number; used_in: number }

export async function listSupplies(f: { q?: string; low?: boolean } = {}): Promise<SupplyRow[]> {
  const where: string[] = []
  const args: string[] = []
  if (f.q) { where.push('s.name LIKE ?'); args.push(`%${f.q}%`) }
  if (f.low) where.push('s.active = 1 AND s.stock <= s.min_stock')
  return all<SupplyRow>(
    `SELECT s.*, (SELECT COUNT(*) FROM recipe_items r WHERE r.supply_id = s.id) AS used_in FROM supplies s
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY (s.active = 1 AND s.stock <= s.min_stock) DESC, s.name`,
    args,
  )
}

export async function getSupply(id: string) {
  return one<SupplyRow>('SELECT s.*, (SELECT COUNT(*) FROM recipe_items r WHERE r.supply_id = s.id) AS used_in FROM supplies s WHERE s.id = ?', [id])
}

export async function lowStockSupplies() {
  return all<SupplyRow>(
    'SELECT s.*, 0 AS used_in FROM supplies s WHERE s.active = 1 AND s.stock <= s.min_stock ORDER BY (s.stock * 1.0 / NULLIF(s.min_stock, 0)), s.name',
  )
}

export async function createSupply(s: { name: string; unit: string; stock: number; minStock: number; active: boolean }, ctx: Ctx) {
  const id = newId()
  try {
    await getClientBatch([
      { sql: 'INSERT INTO supplies (id, name, unit, stock, min_stock, active, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', args: [id, s.name, s.unit, s.stock, s.minStock, s.active ? 1 : 0, ctx.now] },
      ...(s.stock > 0
        ? [{ sql: "INSERT INTO inventory_movements (id, supply_id, type, quantity, stock_after, sale_id, user_id, note, created_at) VALUES (?, ?, 'ingreso', ?, ?, NULL, ?, 'Stock inicial', ?)", args: [newId(), id, s.stock, s.stock, ctx.userId, ctx.now] }]
        : []),
    ])
  } catch (err) {
    if (errMessage(err).includes('UNIQUE')) throw new ApiError('CONFLICTO', 'Ya existe un insumo con ese nombre')
    throw err
  }
  return id
}

export async function updateSupply(id: string, s: { name: string; unit: string; minStock: number; active: boolean }, ctx: Ctx) {
  const rs = await run('UPDATE supplies SET name = ?, unit = ?, min_stock = ?, active = ?, updated_at = ? WHERE id = ?', [s.name, s.unit, s.minStock, s.active ? 1 : 0, ctx.now, id])
  if (rs.rowsAffected === 0) throw new ApiError('NO_ENCONTRADO', 'El insumo no existe')
}

/** Ingreso (suma) o ajuste (con signo). Atómico; el CHECK(stock >= 0) impide dejarlo negativo. */
export async function addMovement(supplyId: string, m: { type: 'ingreso' | 'ajuste'; quantity: number; note?: string }, ctx: Ctx) {
  const id = newId()
  try {
    const rs = await getClientBatch([
      { sql: 'UPDATE supplies SET stock = stock + ?, updated_at = ? WHERE id = ?', args: [m.quantity, ctx.now, supplyId] },
      {
        sql: `INSERT INTO inventory_movements (id, supply_id, type, quantity, stock_after, sale_id, user_id, note, created_at)
              SELECT ?, id, ?, ?, stock, NULL, ?, ?, ? FROM supplies WHERE id = ?`,
        args: [id, m.type, m.quantity, ctx.userId, m.note ?? null, ctx.now, supplyId],
      },
      { sql: 'SELECT stock FROM supplies WHERE id = ?', args: [supplyId] },
    ])
    if (rs[0].rowsAffected === 0) throw new ApiError('NO_ENCONTRADO', 'El insumo no existe')
    return { movementId: id, stock: Number(rs[2].rows[0].stock) }
  } catch (err) {
    if (errMessage(err).includes('stock >= 0')) throw new ApiError('VALIDACION', 'El ajuste dejaría el stock en negativo')
    throw err
  }
}

export type MovementRow = {
  id: string; supply_id: string; supply_name: string; unit: string; type: string; quantity: number; stock_after: number
  sale_id: string | null; invoice_id: string | null; invoice_number: number | null; user_name: string; note: string | null; created_at: number
}

export async function listMovements(f: { supplyId?: string; type?: string; limit?: number } = {}) {
  const where: string[] = []
  const args: (string | number)[] = []
  if (f.supplyId) { where.push('m.supply_id = ?'); args.push(f.supplyId) }
  if (f.type) { where.push('m.type = ?'); args.push(f.type) }
  return all<MovementRow>(
    `SELECT m.id, m.supply_id, s.name AS supply_name, s.unit, m.type, m.quantity, m.stock_after, m.sale_id, i.id AS invoice_id, i.number AS invoice_number,
            u.name AS user_name, m.note, m.created_at
       FROM inventory_movements m JOIN supplies s ON s.id = m.supply_id JOIN users u ON u.id = m.user_id
       LEFT JOIN invoices i ON i.sale_id = m.sale_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY m.created_at DESC, m.rowid DESC LIMIT ?`,
    [...args, f.limit ?? 100],
  )
}
