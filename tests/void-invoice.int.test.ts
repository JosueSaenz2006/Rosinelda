import { expect, it } from 'vitest'
import { checkout } from '@/server/services/checkout'
import { voidInvoice } from '@/server/services/void-invoice'
import { count, makeDb, stockOf } from './helpers/db'

it('dos anulaciones del mismo administrador en el mismo milisegundo reponen el stock una sola vez', async ({ onTestFinished }) => {
  const { client, ids, cajeroId, adminId } = await makeDb()
  onTestFinished(() => client.close())
  const stocks = () => Promise.all([ids.vainilla, ids.crema, ids.leche, ids.vaso].map((id) => stockOf(client, id)))
  const initial = await stocks()
  const { body } = await checkout({
    checkoutId: crypto.randomUUID(),
    items: [{ productId: ids.copa, quantity: 2 }, { productId: ids.latte, quantity: 1 }],
    payment: { method: 'tarjeta', testCard: '4242' },
  }, { userId: cajeroId, now: Date.now() })

  const ctx = { userId: adminId, now: Date.now() }
  const cancel = () => voidInvoice(body.invoiceId, 'Pedido duplicado en caja', ctx)
  const results = await Promise.allSettled([cancel(), cancel()])

  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(results.find((r) => r.status === 'rejected')).toMatchObject({ reason: { status: 409, code: 'YA_ANULADA' } })
  expect(await stocks()).toEqual(initial)
  expect(await count(client, 'inventory_movements', "type='anulacion' AND sale_id=?", [body.saleId])).toBe(4)
})
