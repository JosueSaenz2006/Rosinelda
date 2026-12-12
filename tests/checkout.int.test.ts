import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkout } from '@/server/services/checkout'
import { voidInvoice } from '@/server/services/void-invoice'
import { addMovement } from '@/server/services/inventory'
import { ApiError } from '@/server/errors'
import { listInvoices } from '@/server/services/invoices'
import type { CheckoutInput } from '@/lib/validation'
import { count, makeDb, stockOf, type Fixture } from './helpers/db'

let fx: Fixture
const ctx = () => ({ userId: fx.cajeroId, now: Date.now() })
const order = (payment: CheckoutInput['payment'], extra: Partial<CheckoutInput> = {}): CheckoutInput => ({
  checkoutId: crypto.randomUUID(),
  items: [{ productId: fx.ids.copa, quantity: 2 }, { productId: fx.ids.latte, quantity: 1 }],
  payment,
  ...extra,
})

async function expectApiError(p: Promise<unknown>, code: string) {
  const err = await p.catch((e) => e)
  expect(err).toBeInstanceOf(ApiError)
  expect((err as ApiError).code).toBe(code)
  return err as ApiError
}

beforeEach(async () => {
  fx = await makeDb()
})

describe('checkout atómico', () => {
  const card = { method: 'tarjeta', testCard: '4242' } as const

  it.each([
    ['precio', "UPDATE products SET price_cents = 455 WHERE id = 'prod-copa'"],
    ['producto inactivo', "UPDATE products SET active = 0 WHERE id = 'prod-copa'"],
    ['cantidad de receta', "UPDATE recipe_items SET quantity = 2 WHERE supply_id = 'sup-vaso'"],
    ['ingrediente adicional', "INSERT INTO recipe_items VALUES ('prod-copa','sup-leche',1)"],
    ['ingrediente eliminado', "DELETE FROM recipe_items WHERE supply_id = 'sup-vaso'"],
    ['insumo inactivo', "UPDATE supplies SET active = 0 WHERE id = 'sup-vaso'"],
    ['IVA', "UPDATE settings SET value = '1200' WHERE key = 'iva_rate_bp'"],
    ['promoción', "UPDATE promotions SET discount_percent = 25 WHERE id = 'oferta'"],
  ])('no cobra con datos obsoletos si cambia %s antes del batch', async (_, change) => {
    await fx.client.execute("INSERT INTO promotions (id,title,discount_percent,created_at,updated_at) VALUES ('oferta','Prueba',10,1,1)")
    const batch = fx.client.batch.bind(fx.client)
    vi.spyOn(fx.client, 'batch').mockImplementationOnce(async (stmts, mode) => {
      expect(mode).toBe('write')
      await fx.client.execute(change)
      return batch(stmts, mode)
    })
    await expect(checkout(order(card, { promotionId: 'oferta' }), ctx())).rejects.toMatchObject({ status: 409 })
    for (const table of ['sales', 'sale_items', 'invoices', 'inventory_movements']) expect(await count(fx.client, table)).toBe(0)
    expect(await count(fx.client, 'payment_attempts', "status='aprobado'")).toBe(0)
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000)
  })

  it('un producto sin receta no se vende aunque esté activo', async () => {
    await fx.client.execute("DELETE FROM recipe_items WHERE product_id='prod-copa'")
    await expect(checkout(order(card), ctx())).rejects.toMatchObject({ status: 409 })
    expect(await count(fx.client, 'sales')).toBe(0)
  })

  it('solo el mismo pedido del mismo usuario admite reintentos, incluso tras cambiar el catálogo', async () => {
    const input = order(card, { discount: { type: 'percent', value: 10, reason: 'Prueba' } })
    const sale = await checkout(input, ctx())
    await fx.client.execute("UPDATE products SET price_cents = 100 WHERE id = 'prod-copa'")
    const retry = await checkout({ ...input, items: [...input.items].reverse() }, ctx())
    expect(retry.body).toEqual(sale.body)
    const changes: Partial<CheckoutInput>[] = [
      { items: [{ productId: fx.ids.latte, quantity: 2 }] },
      { items: [{ ...input.items[0], quantity: 1 }, input.items[1]] },
      { payment: { method: 'tarjeta', testCard: '0002' } },
      { payment: { method: 'efectivo', cashReceivedCents: 1500 } },
      { customer: { name: 'Cliente demo', idNumber: '9999999999' } },
      { discount: { type: 'amount', value: 115, reason: 'Prueba' } },
      { discount: undefined, promotionId: 'otra' },
    ]
    for (const change of changes) {
      await expect(checkout({ ...input, ...change }, ctx())).rejects.toMatchObject({ status: 409, code: 'CONFLICTO' })
    }
    await expect(checkout(input, { ...ctx(), userId: fx.adminId })).rejects.toMatchObject({ status: 409 })
    expect(await count(fx.client, 'sales')).toBe(1)
    expect(await count(fx.client, 'payment_attempts')).toBe(1)
  })

  it('dos pedidos simultáneos distintos con un checkoutId dejan una venta y un conflicto', async () => {
    const input = order(card)
    const results = await Promise.allSettled([checkout(input, ctx()), checkout({ ...input, items: input.items.slice(1) }, ctx())])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(results.find((r) => r.status === 'rejected')?.reason).toMatchObject({ code: 'CONFLICTO', status: 409 })
    expect(await count(fx.client, 'invoices')).toBe(1)
  })

  it('busca la factura por el número completo impreso o por su secuencial', async () => {
    const { body } = await checkout(order(card), ctx())
    for (const q of [body.invoiceDisplay, '000000001', '1']) {
      expect((await listInvoices({ q })).rows[0]?.id).toBe(body.invoiceId)
    }
  })

  it('efectivo $20: crea venta, factura 1, líneas, intento, movimientos y vuelto', async () => {
    const r = await checkout(order({ method: 'efectivo', cashReceivedCents: 2000 }), ctx())
    expect(r.status).toBe(201)
    expect(r.body.invoiceNumber).toBe(1)
    expect(r.body.invoiceDisplay).toBe('001-001-000000001')
    expect(r.body.totals.totalCents).toBe(1323)
    expect(r.body.changeCents).toBe(677)
    expect(await count(fx.client, 'sales')).toBe(1)
    expect(await count(fx.client, 'sale_items')).toBe(2)
    expect(await count(fx.client, 'payment_attempts', "status='aprobado'")).toBe(1)
    expect(await count(fx.client, 'inventory_movements', "type='venta'")).toBe(4)
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000 - 240)
    expect(await stockOf(fx.client, fx.ids.crema)).toBe(2000 - 70) // 2×30 + 1×10, sumado entre líneas
    expect(await stockOf(fx.client, fx.ids.vaso)).toBe(48)
  })

  it('tarjeta 0002: guarda el intento rechazado y no crea venta, factura ni movimiento', async () => {
    const err = await expectApiError(checkout(order({ method: 'tarjeta', testCard: '0002' }), ctx()), 'PAGO_RECHAZADO')
    expect(err.status).toBe(402)
    expect(await count(fx.client, 'sales')).toBe(0)
    expect(await count(fx.client, 'invoices')).toBe(0)
    expect(await count(fx.client, 'inventory_movements')).toBe(0)
    expect(await count(fx.client, 'payment_attempts', "status='rechazado' AND sale_id IS NULL")).toBe(1)
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000)
  })

  it('luego 4242 emite la factura siguiente', async () => {
    await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    await checkout(order({ method: 'tarjeta', testCard: '0002' }), ctx()).catch(() => {})
    const r = await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    expect(r.body.invoiceNumber).toBe(2)
  })

  it('mismo checkoutId no duplica (idempotencia)', async () => {
    const input = order({ method: 'tarjeta', testCard: '4242' })
    const a = await checkout(input, ctx())
    const b = await checkout(input, ctx())
    expect(b.status).toBe(200)
    expect(b.body.saleId).toBe(a.body.saleId)
    expect(await count(fx.client, 'sales')).toBe(1)
    expect(await count(fx.client, 'invoices')).toBe(1)
  })

  it('dos cobros simultáneos con el mismo checkoutId dejan una sola venta', async () => {
    const input = order({ method: 'tarjeta', testCard: '4242' })
    const [a, b] = await Promise.all([checkout(input, ctx()), checkout(input, ctx())])
    expect(a.body.saleId).toBe(b.body.saleId)
    expect(await count(fx.client, 'sales')).toBe(1)
  })

  it('sin stock: 409 nombrando el insumo, intento error y nada más', async () => {
    await addMovement(fx.ids.vaso, { type: 'ajuste', quantity: -49, note: 'Prueba' }, { userId: fx.adminId, now: Date.now() })
    const err = await expectApiError(checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx()), 'SIN_STOCK')
    expect(err.message).toContain('Vaso de copa')
    expect((err.details as { faltantes: { needed: number; available: number }[] }).faltantes[0]).toMatchObject({ needed: 2, available: 1 })
    expect(await count(fx.client, 'sales')).toBe(0)
    expect(await count(fx.client, 'payment_attempts', "status='error'")).toBe(1)
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000)
  })

  it('carrera entre cajas: el CHECK(stock >= 0) revierte el batch completo', async () => {
    // Quedan 3 vasos; dos cajas venden 2 copas cada una a la vez.
    await addMovement(fx.ids.vaso, { type: 'ajuste', quantity: -47, note: 'Prueba' }, { userId: fx.adminId, now: Date.now() })
    const one = () => checkout({ checkoutId: crypto.randomUUID(), items: [{ productId: fx.ids.copa, quantity: 2 }], payment: { method: 'tarjeta', testCard: '4242' } }, ctx())
    const results = await Promise.allSettled([one(), one()])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(await count(fx.client, 'sales')).toBe(1)
    expect(await stockOf(fx.client, fx.ids.vaso)).toBe(1)
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000 - 240)
  })

  it('producto inactivo: 409', async () => {
    await expectApiError(
      checkout({ checkoutId: crypto.randomUUID(), items: [{ productId: fx.ids.inactivo, quantity: 1 }], payment: { method: 'tarjeta', testCard: '4242' } }, ctx()),
      'PRODUCTO_INACTIVO',
    )
  })

  it('efectivo insuficiente: intento rechazado', async () => {
    await expectApiError(checkout(order({ method: 'efectivo', cashReceivedCents: 500 }), ctx()), 'PAGO_RECHAZADO')
    expect(await count(fx.client, 'payment_attempts', "status='rechazado' AND method='efectivo'")).toBe(1)
  })

  it('referencia de transferencia repetida: 409', async () => {
    await checkout(order({ method: 'transferencia', reference: 'BP123456' }), ctx())
    await expectApiError(checkout(order({ method: 'transferencia', reference: 'BP123456' }), ctx()), 'REFERENCIA_DUPLICADA')
    expect(await count(fx.client, 'sales')).toBe(1)
  })

  it('descuento manual se guarda con motivo', async () => {
    const r = await checkout(order({ method: 'tarjeta', testCard: '4242' }, { discount: { type: 'percent', value: 10, reason: 'Cliente frecuente' } }), ctx())
    expect(r.body.totals).toMatchObject({ subtotalCents: 1150, discountCents: 115, taxableCents: 1035, ivaCents: 155, totalCents: 1190 })
  })
})

describe('anulación', () => {
  it('devuelve el stock, marca venta y factura y agrega movimientos anulacion', async () => {
    const r = await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    await voidInvoice(r.body.invoiceId, 'Cliente devolvió el pedido completo', { userId: fx.adminId, now: Date.now() })
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000)
    expect(await stockOf(fx.client, fx.ids.crema)).toBe(2000)
    expect(await count(fx.client, 'sales', "status='anulada'")).toBe(1)
    expect(await count(fx.client, 'invoices', "status='anulada'")).toBe(1)
    expect(await count(fx.client, 'inventory_movements', "type='anulacion'")).toBe(4)
    expect(await count(fx.client, 'inventory_movements', "type='venta'")).toBe(4) // nunca borra
  })

  it('anular dos veces: 409 YA_ANULADA y el stock no se duplica', async () => {
    const r = await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    await voidInvoice(r.body.invoiceId, 'Error del cajero al cobrar', { userId: fx.adminId, now: Date.now() })
    await expectApiError(voidInvoice(r.body.invoiceId, 'Error del cajero al cobrar', { userId: fx.adminId, now: Date.now() + 1 }), 'YA_ANULADA')
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000)
  })

  it('dos anulaciones simultáneas devuelven el stock una sola vez', async () => {
    const r = await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    const t = Date.now()
    const res = await Promise.allSettled([
      voidInvoice(r.body.invoiceId, 'Anulación concurrente uno', { userId: fx.adminId, now: t }),
      voidInvoice(r.body.invoiceId, 'Anulación concurrente dos', { userId: fx.adminId, now: t + 5 }),
    ])
    expect(res.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    expect(await stockOf(fx.client, fx.ids.vainilla)).toBe(5000)
    expect(await count(fx.client, 'inventory_movements', "type='anulacion'")).toBe(4)
  })

  it('el número de factura nunca se reutiliza tras anular', async () => {
    const a = await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    await voidInvoice(a.body.invoiceId, 'Prueba de numeración', { userId: fx.adminId, now: Date.now() })
    const b = await checkout(order({ method: 'tarjeta', testCard: '4242' }), ctx())
    expect(b.body.invoiceNumber).toBe(2)
  })
})
