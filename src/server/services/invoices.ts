import 'server-only'
import { all, one } from './_shared'

export type InvoiceListRow = {
  id: string; number: number; customer_name: string; total_cents: number; payment_method: string
  status: 'emitida' | 'anulada'; issued_at: number; cashier: string
}

export async function listInvoices(f: { q?: string; status?: string; from?: number; to?: number; limit?: number; offset?: number }) {
  const where: string[] = []
  const args: (string | number)[] = []
  if (f.q) {
    const sequence = /^(?:001-001-)?(\d{1,9})$/.exec(f.q)?.[1]
    const n = Number(sequence)
    where.push('(i.customer_name LIKE ? OR i.customer_id_number LIKE ?' + (n ? ' OR i.number = ?' : '') + ')')
    args.push(`%${f.q}%`, `%${f.q}%`)
    if (n) args.push(n)
  }
  if (f.status === 'emitida' || f.status === 'anulada') { where.push('i.status = ?'); args.push(f.status) }
  if (f.from) { where.push('i.issued_at >= ?'); args.push(f.from) }
  if (f.to) { where.push('i.issued_at < ?'); args.push(f.to) }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const limit = f.limit ?? 30
  const rows = await all<InvoiceListRow>(
    `SELECT i.id, i.number, i.customer_name, i.total_cents, i.payment_method, i.status, i.issued_at, u.name AS cashier
       FROM invoices i JOIN sales s ON s.id = i.sale_id JOIN users u ON u.id = s.user_id
       ${w} ORDER BY i.number DESC LIMIT ? OFFSET ?`,
    [...args, limit + 1, f.offset ?? 0],
  )
  return { rows: rows.slice(0, limit), hasMore: rows.length > limit }
}

export type InvoiceDetail = {
  id: string; number: number; sale_id: string; customer_name: string; customer_id_number: string; customer_email: string | null
  customer_address: string | null; subtotal_cents: number; discount_cents: number; iva_rate_bp: number; iva_cents: number
  total_cents: number; payment_method: string; status: 'emitida' | 'anulada'; void_reason: string | null; voided_at: number | null
  voided_by_name: string | null; issued_at: number; cashier: string; discount_reason: string | null
  items: { product_name: string; unit_price_cents: number; quantity: number; line_total_cents: number }[]
  payment: { cash_received_cents: number | null; change_cents: number | null; card_last4: string | null; transfer_reference: string | null } | null
  movements: { supply_name: string; unit: string; type: string; quantity: number; stock_after: number; created_at: number }[]
}

export async function getInvoiceDetail(id: string): Promise<InvoiceDetail | null> {
  const inv = await one<Omit<InvoiceDetail, 'items' | 'payment' | 'movements'>>(
    `SELECT i.*, u.name AS cashier, vb.name AS voided_by_name, s.discount_reason
       FROM invoices i JOIN sales s ON s.id = i.sale_id JOIN users u ON u.id = s.user_id LEFT JOIN users vb ON vb.id = i.voided_by
      WHERE i.id = ?`,
    [id],
  )
  if (!inv) return null
  const [items, payment, movements] = await Promise.all([
    all<InvoiceDetail['items'][number]>(
      'SELECT product_name, unit_price_cents, quantity, line_total_cents FROM sale_items WHERE sale_id = ? ORDER BY rowid',
      [inv.sale_id],
    ),
    one<NonNullable<InvoiceDetail['payment']>>(
      "SELECT cash_received_cents, change_cents, card_last4, transfer_reference FROM payment_attempts WHERE sale_id = ? AND status = 'aprobado'",
      [inv.sale_id],
    ),
    all<InvoiceDetail['movements'][number]>(
      `SELECT su.name AS supply_name, su.unit, m.type, m.quantity, m.stock_after, m.created_at
         FROM inventory_movements m JOIN supplies su ON su.id = m.supply_id WHERE m.sale_id = ? ORDER BY m.created_at, su.name`,
      [inv.sale_id],
    ),
  ])
  return { ...inv, items, payment, movements }
}
