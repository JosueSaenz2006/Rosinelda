import 'server-only'
import type { InStatement } from '@libsql/client'
import { ApiError } from '@/server/errors'
import { computeDiscount, computeTotals, formatUSD, lineTotal, type DiscountInput, type Line, type Totals } from '@/lib/money'
import { evaluatePayment } from '@/lib/payment-rules'
import { aggregateConsumption, findShortages, formatQty, type RecipeItem, type Shortage } from '@/lib/recipes'
import { formatInvoiceNumber } from '@/lib/invoice-number'
import type { CheckoutInput } from '@/lib/validation'
import { all, one, run, newId, getClientBatch, errMessage, type Ctx } from './_shared'
import { getIvaRateBp } from './settings'
import { getActivePromotionById, type PromotionRow } from './promotions'

export type CheckoutResult = {
  saleId: string
  invoiceId: string
  invoiceNumber: number
  invoiceDisplay: string
  totals: Totals
  changeCents?: number
}

type ProductRow = { id: string; name: string; price_cents: number; active: number }
type SupplyRow = { id: string; name: string; unit: string; stock: number }

/**
 * Venta atómica: el pago aprobado crea venta, líneas, intento, factura y movimientos de inventario
 * en UN solo client.batch('write'). Los intentos rechazados se guardan fuera del batch.
 * Devuelve status 201 (nueva) o 200 (idempotente: el checkoutId ya tenía venta).
 */
export async function checkout(input: CheckoutInput, ctx: Ctx): Promise<{ status: 200 | 201; body: CheckoutResult }> {
  // 2. Idempotencia
  const existing = await findMatchingSale(input, ctx)
  if (existing) return { status: 200, body: existing }

  // 3. Lecturas: productos, recetas, IVA, promoción
  const productIds = [...new Set(input.items.map((i) => i.productId))]
  const ph = productIds.map(() => '?').join(',')
  const products = await all<ProductRow>(`SELECT id, name, price_cents, active FROM products WHERE id IN (${ph})`, productIds)
  const byId = new Map(products.map((p) => [p.id, p]))
  const unavailable = productIds.filter((id) => byId.get(id)?.active !== 1)
  if (unavailable.length) {
    const names = unavailable.map((id) => byId.get(id)?.name ?? 'Producto eliminado')
    throw new ApiError('PRODUCTO_INACTIVO', `No disponible para la venta: ${names.join(', ')}`, { productIds: unavailable })
  }
  const recipes = await all<{ product_id: string; supply_id: string; quantity: number }>(
    `SELECT product_id, supply_id, quantity FROM recipe_items WHERE product_id IN (${ph})`,
    productIds,
  )
  const withRecipe = new Set(recipes.map((r) => r.product_id))
  const missing = products.filter((p) => !withRecipe.has(p.id))
  if (missing.length) throw new ApiError('PRODUCTO_INACTIVO', `Sin receta: ${missing.map((p) => p.name).join(', ')}`)
  const ivaRateBp = await getIvaRateBp()

  let discount: DiscountInput = null
  let promo: PromotionRow | null = null
  let discountReason = manualReason(input.discount)
  if (input.promotionId) {
    promo = await getActivePromotionById(input.promotionId, ctx.now)
    if (!promo || promo.discount_percent == null) throw new ApiError('VALIDACION', 'La promoción no está vigente')
    discount = { type: 'promo', percent: promo.discount_percent, productId: promo.product_id }
    discountReason = `Promoción: ${promo.title}`
  } else if (input.discount) {
    discount = { type: input.discount.type, value: input.discount.value }
  }

  // 4. Totales (el servidor ignora cualquier precio del cliente)
  const lines: (Line & { name: string })[] = mergeLines(input.items).map((i) => {
    const p = byId.get(i.productId)!
    return { productId: p.id, name: p.name, unitPriceCents: p.price_cents, quantity: i.quantity }
  })
  const totals = computeTotals({ lines, discount, ivaRateBp })
  if (promo && totals.discountCents === 0) throw new ApiError('VALIDACION', 'La promoción no aplica a ningún producto del pedido')

  // 5–6. Consumo por insumo y prevalidación de stock (mensaje con el insumo exacto)
  const recipeItems: RecipeItem[] = recipes.map((r) => ({ productId: r.product_id, supplyId: r.supply_id, quantity: r.quantity }))
  const consumption = aggregateConsumption(lines, recipeItems)
  const supplyIds = [...consumption.keys()]
  const stockQuery = `SELECT id, name, unit, CASE WHEN active = 1 THEN stock ELSE 0 END AS stock
                        FROM supplies WHERE id IN (${supplyIds.map(() => '?').join(',')})`
  const supplies = await all<SupplyRow>(stockQuery, supplyIds)
  const shortages = findShortages(consumption, supplies)
  const method = input.payment.method
  if (shortages.length) {
    const retry = await findMatchingSale(input, ctx)
    if (retry) return { status: 200, body: retry }
    await saveAttempt(input, ctx, totals.totalCents, 'error', shortageReason(shortages))
    throw stockError(shortages)
  }

  // 7. Pago simulado (regla pura)
  const payment = evaluatePayment(input.payment, totals.totalCents)
  if (payment.status === 'rechazado') {
    const attemptId = await saveAttempt(input, ctx, totals.totalCents, 'rechazado', payment.reason)
    throw new ApiError('PAGO_RECHAZADO', payment.reason ?? 'Pago rechazado', { attemptId })
  }

  // 8. Un solo batch de escritura
  const saleId = newId()
  const invoiceId = newId()
  const now = ctx.now
  const customer = input.customer
  // Comparamos el conjunto completo en el lote de escritura. El conteo detecta
  // ingredientes agregados y EXCEPT detecta bajas, sustituciones y cambios de valor.
  const snapshot = recipes.map((r) => {
    const p = byId.get(r.product_id)!
    return [p.id, p.name, p.price_cents, r.supply_id, r.quantity]
  })
  const created = 'EXISTS (SELECT 1 FROM sales WHERE id = ?)'
  const statements: InStatement[] = [
    {
      sql: `WITH current_recipe AS (
              SELECT p.id, p.name, p.price_cents, r.supply_id, r.quantity
                FROM products p JOIN recipe_items r ON p.id = r.product_id
                JOIN supplies s ON s.id = r.supply_id
               WHERE p.id IN (${ph}) AND p.active = 1 AND s.active = 1
            )
            INSERT INTO sales (id, checkout_id, user_id, status, subtotal_cents, discount_cents, taxable_cents, iva_rate_bp, iva_cents, total_cents, promotion_id, discount_reason, created_at)
            SELECT ?, ?, ?, 'completada', ?, ?, ?, ?, ?, ?, ?, ?, ?
             WHERE (SELECT COUNT(*) FROM recipe_items WHERE product_id IN (${ph})) = ?
               AND NOT EXISTS (
                 SELECT json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]'),
                        json_extract(value,'$[3]'), json_extract(value,'$[4]') FROM json_each(?)
                 EXCEPT SELECT * FROM current_recipe
               )
               AND (SELECT value FROM settings WHERE key = 'iva_rate_bp') = ?
               AND (? IS NULL OR EXISTS (
                 SELECT 1 FROM promotions WHERE id = ? AND active = 1 AND discount_percent = ?
                    AND product_id IS ? AND title = ? AND (starts_at IS NULL OR starts_at <= ?)
                    AND (ends_at IS NULL OR ends_at > ?)
               ))`,
      args: [...productIds, saleId, input.checkoutId, ctx.userId, totals.subtotalCents, totals.discountCents,
        totals.taxableCents, totals.ivaRateBp, totals.ivaCents, totals.totalCents, promo?.id ?? null, discountReason, now,
        ...productIds, snapshot.length, JSON.stringify(snapshot), String(ivaRateBp), promo?.id ?? null, promo?.id ?? null,
        promo?.discount_percent ?? null, promo?.product_id ?? null, promo?.title ?? null, now, now],
    },
    ...lines.map((l) => ({
      sql: `INSERT INTO sale_items (id, sale_id, product_id, product_name, unit_price_cents, quantity, line_total_cents)
            SELECT ?, ?, ?, ?, ?, ?, ? WHERE ${created}`,
      args: [newId(), saleId, l.productId, l.name, l.unitPriceCents, l.quantity, lineTotal(l), saleId],
    })),
  ]
  for (const [supplyId, qty] of consumption) {
    statements.push(
      { sql: `UPDATE supplies SET stock = stock - ?, updated_at = ? WHERE id = ? AND ${created}`, args: [qty, now, supplyId, saleId] },
      {
        sql: `INSERT INTO inventory_movements (id, supply_id, type, quantity, stock_after, sale_id, user_id, note, created_at)
              SELECT ?, ?, 'venta', ?, (SELECT stock FROM supplies WHERE id = ?), ?, ?, NULL, ? WHERE ${created}`,
        args: [newId(), supplyId, -qty, supplyId, saleId, ctx.userId, now, saleId],
      },
    )
  }
  statements.push(
    {
      sql: `INSERT INTO payment_attempts (id, checkout_id, sale_id, user_id, method, status, amount_cents, cash_received_cents, change_cents, card_last4, transfer_reference, reason, created_at)
            SELECT ?, ?, ?, ?, ?, 'aprobado', ?, ?, ?, ?, ?, NULL, ? WHERE ${created}`,
      args: [newId(), input.checkoutId, saleId, ctx.userId, method, totals.totalCents, ...paymentColumns(input, payment.changeCents), now, saleId],
    },
    {
      sql: `INSERT INTO invoices (id, number, sale_id, customer_name, customer_id_number, customer_email, customer_address, subtotal_cents, discount_cents, iva_rate_bp, iva_cents, total_cents, payment_method, status, issued_at)
            SELECT ?, (SELECT COALESCE(MAX(number), 0) + 1 FROM invoices), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'emitida', ? WHERE ${created}`,
      args: [invoiceId, saleId, customer?.name ?? 'Consumidor final', customer?.idNumber ?? '9999999999999', customer?.email ?? null, customer?.address ?? null, totals.subtotalCents, totals.discountCents, totals.ivaRateBp, totals.ivaCents, totals.totalCents, method, now, saleId],
    },
    { sql: 'SELECT number FROM invoices WHERE id = ?', args: [invoiceId] },
  )

  try {
    const results = await getClientBatch(statements)
    if (!results.at(-1)?.rows.length) {
      const retry = await findMatchingSale(input, ctx)
      if (retry) return { status: 200, body: retry }
      const message = 'El catálogo, la receta o los impuestos cambiaron. Revisa el pedido antes de cobrar de nuevo.'
      await saveAttempt(input, ctx, totals.totalCents, 'error', message)
      throw new ApiError('CONFLICTO', message)
    }
    const invoiceNumber = Number(results[results.length - 1].rows[0].number)
    return {
      status: 201,
      body: { saleId, invoiceId, invoiceNumber, invoiceDisplay: formatInvoiceNumber(invoiceNumber), totals, changeCents: payment.changeCents },
    }
  } catch (err) {
    if (err instanceof ApiError) throw err
    const msg = errMessage(err)
    if (msg.includes('stock >= 0')) {
      // Otra caja vendió antes: el CHECK revirtió todo el batch.
      const fresh = await all<SupplyRow>(stockQuery, supplyIds)
      const s = findShortages(consumption, fresh)
      await saveAttempt(input, ctx, totals.totalCents, 'error', shortageReason(s))
      throw stockError(s)
    }
    if (msg.includes('sales.checkout_id')) {
      const again = await findMatchingSale(input, ctx)
      if (again) return { status: 200, body: again }
    }
    if (msg.includes('payment_attempts.transfer_reference')) {
      await saveAttempt(input, ctx, totals.totalCents, 'rechazado', 'Referencia de transferencia ya utilizada')
      throw new ApiError('REFERENCIA_DUPLICADA', 'Esa referencia de transferencia ya se usó en otro pago')
    }
    await saveAttempt(input, ctx, totals.totalCents, 'error', 'Error al registrar la venta').catch(() => {})
    throw err
  }
}

function mergeLines(items: { productId: string; quantity: number }[]) {
  const m = new Map<string, number>()
  for (const i of items) m.set(i.productId, (m.get(i.productId) ?? 0) + i.quantity)
  return [...m].map(([productId, quantity]) => ({ productId, quantity }))
}

function paymentColumns(input: CheckoutInput, changeCents?: number): (string | number | null)[] {
  const p = input.payment
  return [
    p.method === 'efectivo' ? p.cashReceivedCents : null,
    p.method === 'efectivo' ? (changeCents ?? null) : null,
    p.method === 'tarjeta' ? p.testCard : null,
    p.method === 'transferencia' ? p.reference : null,
  ]
}

async function saveAttempt(input: CheckoutInput, ctx: Ctx, amountCents: number, status: 'rechazado' | 'error', reason: string | null) {
  const id = newId()
  // Una referencia rechazada no se guarda como transfer_reference aprobada; el índice único es parcial.
  await run(
    `INSERT INTO payment_attempts (id, checkout_id, sale_id, user_id, method, status, amount_cents, cash_received_cents, change_cents, card_last4, transfer_reference, reason, created_at)
     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.checkoutId, ctx.userId, input.payment.method, status, amountCents, ...paymentColumns(input, undefined), reason, ctx.now],
  )
  return id
}

function shortageReason(s: Shortage[]) {
  return `Sin stock: ${s.map((x) => `${x.name} (faltan ${formatQty(x.needed - x.available, x.unit)})`).join(', ')}`
}

function stockError(s: Shortage[]) {
  return new ApiError('SIN_STOCK', shortageReason(s), { faltantes: s })
}

// Conserva el tipo y valor solicitado aunque dos descuentos produzcan el mismo total.
function manualReason(d: CheckoutInput['discount']) {
  if (!d) return null
  return `${d.type === 'percent' ? `${d.value} %` : formatUSD(d.value)} · ${d.reason}`
}

async function findMatchingSale(input: CheckoutInput, ctx: Ctx): Promise<CheckoutResult | null> {
  const row = await one<{
    sale_id: string; invoice_id: string; number: number; subtotal_cents: number; discount_cents: number; taxable_cents: number
    iva_rate_bp: number; iva_cents: number; total_cents: number; change_cents: number | null
    user_id: string; promotion_id: string | null; discount_reason: string | null
    method: string; cash_received_cents: number | null; card_last4: string | null; transfer_reference: string | null
    customer_name: string; customer_id_number: string; customer_email: string | null; customer_address: string | null
  }>(
    `SELECT s.id AS sale_id, i.id AS invoice_id, i.number, s.subtotal_cents, s.discount_cents, s.taxable_cents, s.iva_rate_bp, s.iva_cents, s.total_cents,
            s.user_id, s.promotion_id, s.discount_reason, pa.method, pa.cash_received_cents, pa.change_cents, pa.card_last4, pa.transfer_reference,
            i.customer_name, i.customer_id_number, i.customer_email, i.customer_address
       FROM sales s JOIN invoices i ON i.sale_id = s.id JOIN payment_attempts pa ON pa.sale_id = s.id AND pa.status = 'aprobado'
      WHERE s.checkout_id = ?`,
    [input.checkoutId],
  )
  if (!row) return null
  const items = await all<{ product_id: string; quantity: number }>('SELECT product_id, quantity FROM sale_items WHERE sale_id = ?', [row.sale_id])
  const requested = new Map(mergeLines(input.items).map((i) => [i.productId, i.quantity]))
  const [cash, , card, reference] = paymentColumns(input)
  const customer = input.customer
  // Ventas previas a esta versión solo conservaban el motivo y el importe efectivo.
  const legacyDiscount = input.discount && row.discount_reason === input.discount.reason
    && computeDiscount([], row.subtotal_cents, input.discount) === row.discount_cents
  if (ctx.userId !== row.user_id || requested.size !== items.length
    || items.some((i) => requested.get(i.product_id) !== i.quantity)
    || row.promotion_id !== (input.promotionId ?? null)
    || (!input.promotionId && row.discount_reason !== manualReason(input.discount) && !legacyDiscount)
    || row.method !== input.payment.method || row.cash_received_cents !== cash || row.card_last4 !== card || row.transfer_reference !== reference
    || row.customer_name !== (customer?.name ?? 'Consumidor final') || row.customer_id_number !== (customer?.idNumber ?? '9999999999999')
    || row.customer_email !== (customer?.email ?? null) || row.customer_address !== (customer?.address ?? null)) {
    throw new ApiError('CONFLICTO', 'Este identificador ya se usó en otra venta. Revisa las facturas antes de iniciar un pedido nuevo.')
  }
  return {
    saleId: row.sale_id,
    invoiceId: row.invoice_id,
    invoiceNumber: row.number,
    invoiceDisplay: formatInvoiceNumber(row.number),
    totals: {
      subtotalCents: row.subtotal_cents, discountCents: row.discount_cents, taxableCents: row.taxable_cents,
      ivaRateBp: row.iva_rate_bp, ivaCents: row.iva_cents, totalCents: row.total_cents,
    },
    changeCents: row.change_cents ?? undefined,
  }
}

