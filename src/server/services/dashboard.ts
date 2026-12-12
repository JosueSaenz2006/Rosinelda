import 'server-only'
import { ecuadorDateKey, ecuadorDayRange, ecuadorHour, ecuadorLastDays } from '@/lib/dates'
import { readBatch, rowsOf } from './_shared'

export type RangeKey = 'hoy' | '7d' | '30d'

export type Dashboard = {
  range: RangeKey
  cards: { salesCount: number; totalCents: number; avgTicketCents: number; ivaCents: number; discountCents: number; voidedCount: number; rejectedCount: number }
  previousTotalCents: number
  top: { product_id: string; product_name: string; qty: number; cents: number }[]
  byMethod: { method: string; count: number; cents: number }[]
  series: { label: string; cents: number; count: number }[]
  lowStock: { id: string; name: string; unit: string; stock: number; min_stock: number }[]
  lastInvoices: { id: string; number: number; customer_name: string; total_cents: number; status: string; issued_at: number; payment_method: string }[]
  heladoDelDia: { product_name: string; image_url: string | null; qty: number } | null
}

/** Todo el panel en un solo viaje de lectura a Turso. */
export async function getDashboard(range: RangeKey, now: number = Date.now()): Promise<Dashboard> {
  const days = range === 'hoy' ? 1 : range === '7d' ? 7 : 30
  const { start, end } = range === 'hoy' ? ecuadorDayRange(now) : ecuadorLastDays(days, now)
  const prevStart = start - (end - start)
  const today = ecuadorDayRange(now)
  const done = "s.status = 'completada' AND s.created_at >= ? AND s.created_at < ?"
  const r = await readBatch([
    { sql: `SELECT COUNT(*) AS n, COALESCE(SUM(total_cents),0) AS total, COALESCE(SUM(iva_cents),0) AS iva, COALESCE(SUM(discount_cents),0) AS disc FROM sales s WHERE ${done}`, args: [start, end] },
    { sql: "SELECT COUNT(*) AS n FROM sales s WHERE s.status = 'anulada' AND s.created_at >= ? AND s.created_at < ?", args: [start, end] },
    { sql: "SELECT COUNT(*) AS n FROM payment_attempts WHERE status IN ('rechazado','error') AND created_at >= ? AND created_at < ?", args: [start, end] },
    {
      sql: `SELECT si.product_id, si.product_name, SUM(si.quantity) AS qty, SUM(si.line_total_cents) AS cents
              FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE ${done}
             GROUP BY si.product_id ORDER BY qty DESC, cents DESC LIMIT 5`,
      args: [start, end],
    },
    {
      sql: `SELECT pa.method, COUNT(*) AS count, SUM(s.total_cents) AS cents FROM payment_attempts pa JOIN sales s ON s.id = pa.sale_id
             WHERE pa.status = 'aprobado' AND ${done} GROUP BY pa.method ORDER BY cents DESC`,
      args: [start, end],
    },
    { sql: `SELECT s.created_at, s.total_cents FROM sales s WHERE ${done}`, args: [start, end] },
    { sql: 'SELECT id, name, unit, stock, min_stock FROM supplies WHERE active = 1 AND stock <= min_stock ORDER BY (stock * 1.0 / NULLIF(min_stock, 0)), name LIMIT 8', args: [] },
    { sql: 'SELECT id, number, customer_name, total_cents, status, issued_at, payment_method FROM invoices ORDER BY number DESC LIMIT 6', args: [] },
    {
      sql: `SELECT si.product_name, p.image_url, SUM(si.quantity) AS qty FROM sale_items si JOIN sales s ON s.id = si.sale_id
              JOIN products p ON p.id = si.product_id JOIN categories c ON c.id = p.category_id
             WHERE c.slug = 'sabores' AND ${done} GROUP BY si.product_id ORDER BY qty DESC LIMIT 1`,
      args: [today.start, today.end],
    },
    { sql: `SELECT COALESCE(SUM(total_cents),0) AS total FROM sales s WHERE ${done}`, args: [prevStart, start] },
  ])
  const c = r[0].rows[0]
  const salesCount = Number(c.n)
  const totalCents = Number(c.total)
  const salesRows = rowsOf<{ created_at: number; total_cents: number }>(r[5])

  let series: Dashboard['series']
  if (range === 'hoy') {
    const hours = Array.from({ length: 13 }, (_, i) => i + 9) // 09:00–21:00
    series = hours.map((h) => {
      const inHour = salesRows.filter((s) => ecuadorHour(s.created_at) === h)
      return { label: `${String(h).padStart(2, '0')}h`, cents: sum(inHour), count: inHour.length }
    })
  } else {
    series = Array.from({ length: days }, (_, i) => {
      const dayStart = start + i * 86_400_000
      const key = ecuadorDateKey(dayStart)
      const inDay = salesRows.filter((s) => ecuadorDateKey(s.created_at) === key)
      return { label: key.slice(8, 10) + '/' + key.slice(5, 7), cents: sum(inDay), count: inDay.length }
    })
  }

  const helado = rowsOf<{ product_name: string; image_url: string | null; qty: number }>(r[8])[0] ?? null
  return {
    range,
    cards: {
      salesCount, totalCents, avgTicketCents: salesCount ? Math.round(totalCents / salesCount) : 0,
      ivaCents: Number(c.iva), discountCents: Number(c.disc), voidedCount: Number(r[1].rows[0].n), rejectedCount: Number(r[2].rows[0].n),
    },
    previousTotalCents: Number(r[9].rows[0].total),
    top: rowsOf(r[3]),
    byMethod: rowsOf(r[4]),
    series,
    lowStock: rowsOf(r[6]),
    lastInvoices: rowsOf(r[7]),
    heladoDelDia: helado,
  }
}

function sum(rows: { total_cents: number }[]) {
  return rows.reduce((a, s) => a + s.total_cents, 0)
}
