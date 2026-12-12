import 'server-only'
import type { InStatement } from '@libsql/client'
import { ApiError } from '@/server/errors'
import { all, one, newId, getClientBatch, type Ctx } from './_shared'

/** Anula la venta y repone los insumos consumidos según los movimientos originales. */
export async function voidInvoice(invoiceId: string, reason: string, ctx: Ctx) {
  const inv = await one<{ id: string; sale_id: string; status: string; number: number }>(
    'SELECT id, sale_id, status, number FROM invoices WHERE id = ?',
    [invoiceId],
  )
  if (!inv) throw new ApiError('NO_ENCONTRADO', 'La factura no existe')
  if (inv.status === 'anulada') throw new ApiError('YA_ANULADA', 'La factura ya estaba anulada')

  const consumed = await all<{ supply_id: string; qty: number }>(
    "SELECT supply_id, -SUM(quantity) AS qty FROM inventory_movements WHERE sale_id = ? AND type = 'venta' GROUP BY supply_id",
    [inv.sale_id],
  )
  // El lote de escritura mantiene la factura emitida hasta la última sentencia.
  // Un segundo lote la encuentra anulada y omite todas sus escrituras.
  const guard = "EXISTS (SELECT 1 FROM invoices WHERE id = ? AND status = 'emitida')"
  const note = `Anulación de factura ${inv.number}`
  const statements: InStatement[] = [
    { sql: `UPDATE sales SET status = 'anulada' WHERE id = ? AND ${guard}`, args: [inv.sale_id, invoiceId] },
  ]
  for (const c of consumed) {
    statements.push(
      { sql: `UPDATE supplies SET stock = stock + ?, updated_at = ? WHERE id = ? AND ${guard}`, args: [c.qty, ctx.now, c.supply_id, invoiceId] },
      {
        sql: `INSERT INTO inventory_movements (id, supply_id, type, quantity, stock_after, sale_id, user_id, note, created_at)
              SELECT ?, ?, 'anulacion', ?, (SELECT stock FROM supplies WHERE id = ?), ?, ?, ?, ? WHERE ${guard}`,
        args: [newId(), c.supply_id, c.qty, c.supply_id, inv.sale_id, ctx.userId, note, ctx.now, invoiceId],
      },
    )
  }
  statements.push({
    sql: "UPDATE invoices SET status = 'anulada', void_reason = ?, voided_by = ?, voided_at = ? WHERE id = ? AND status = 'emitida'",
    args: [reason, ctx.userId, ctx.now, invoiceId],
  })
  const results = await getClientBatch(statements)
  if (results[results.length - 1].rowsAffected === 0) throw new ApiError('YA_ANULADA', 'La factura ya estaba anulada')
  return { invoiceId, saleId: inv.sale_id, restored: consumed.length }
}
