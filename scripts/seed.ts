/**
 * pnpm db:seed — borra y recarga la BD con datos de demostración.
 * Las ventas históricas se generan llamando al MISMO servicio checkout() de la caja (fechas inyectadas),
 * así el panel y el inventario son consistentes por construcción.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createClient, LibsqlError, type Client, type InStatement } from '@libsql/client'
import bcrypt from 'bcryptjs'
import { setClientForTests } from '../src/server/db/client'
import { ApiError } from '../src/server/errors'
import { runMigrations } from '../src/server/db/migrate'
import { checkout } from '../src/server/services/checkout'
import { voidInvoice } from '../src/server/services/void-invoice'
import { addMovement } from '../src/server/services/inventory'
import { DEFAULT_SETTINGS } from '../src/server/services/settings'
import { ecuadorDayRange, ECUADOR_OFFSET_MS } from '../src/lib/dates'
import type { CheckoutInput } from '../src/lib/validation'
import { computeTotals } from '../src/lib/money'
import { CATEGORIES, FINAL_ADJUSTMENTS, POPULARITY, PRODUCTS, SUPPLIES, USERS } from './seed-data'
import { seedDatabaseUrl, SeedGuardError } from './seed-guard'

function seedError(err: unknown) {
  if (err instanceof SeedGuardError) return err.message
  // El cliente puede incluir la URL y sus parámetros en el mensaje y en la traza.
  if (err instanceof LibsqlError || err instanceof ApiError) return err.code
  return 'ERROR_INTERNO'
}

// PRNG determinista: el seed da siempre los mismos datos.
let s = 1988
const rand = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
const weighted = (entries: [string, number][]) => {
  const total = entries.reduce((a, [, w]) => a + w, 0)
  let r = rand() * total
  for (const [k, w] of entries) if ((r -= w) <= 0) return k
  return entries[0][0]
}

function loadImageMap(): Record<string, string> {
  const map: Record<string, string> = {}
  const file = path.join(process.cwd(), 'scripts/image-map.json')
  if (fs.existsSync(file)) {
    const json = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, { url: string }>
    for (const [slug, v] of Object.entries(json)) map[slug] = v.url
  }
  // Respaldo: WebP locales en public/products (generados por el mismo script con --local).
  const dir = path.join(process.cwd(), 'public/products')
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.webp')) map[f.replace('.webp', '')] ??= `/products/${f}`
  return map
}

async function reset(client: Client) {
  const tables = ['inventory_movements', 'invoices', 'payment_attempts', 'sale_items', 'sales', 'promotions', 'recipe_items', 'products', 'categories', 'supplies', 'settings', 'users', '__migrations']
  await client.execute('PRAGMA foreign_keys = OFF')
  for (const t of tables) await client.execute(`DROP TABLE IF EXISTS ${t}`)
  await client.execute('PRAGMA foreign_keys = ON')
  await runMigrations(client)
}

async function main() {
  const url = seedDatabaseUrl(process.env, process.argv.slice(2))
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  setClientForTests(client)
  const t0 = Date.now()
  console.log('Reiniciando la base con datos de demostración…')
  await reset(client)
  const now = Date.now()
  const images = loadImageMap()

  const userIds: Record<string, string> = {}
  for (const u of USERS) {
    const id = crypto.randomUUID()
    userIds[u.role] = id
    await client.execute({ sql: 'INSERT INTO users (id, name, email, password_hash, role, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)', args: [id, u.name, u.email, await bcrypt.hash(u.password, 10), u.role, now] })
  }
  const adminCtx = (at: number) => ({ userId: userIds.admin, now: at })
  const cashierCtx = (at: number) => ({ userId: rand() < 0.8 ? userIds.cajero : userIds.admin, now: at })

  const start = now - 15 * 86_400_000
  const batch: InStatement[] = [
    ...Object.entries(DEFAULT_SETTINGS).map(([k, v]) => ({ sql: 'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)', args: [k, v, now] })),
    ...CATEGORIES.map((c, i) => ({ sql: 'INSERT INTO categories (id, name, slug, sort_order) VALUES (?, ?, ?, ?)', args: [`cat-${c.slug}`, c.name, c.slug, i + 1] })),
    ...SUPPLIES.flatMap(([key, name, unit, stock, min]) => [
      { sql: 'INSERT INTO supplies (id, name, unit, stock, min_stock, active, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?)', args: [`sup-${key}`, name, unit, stock, min, start] },
      { sql: "INSERT INTO inventory_movements (id, supply_id, type, quantity, stock_after, user_id, note, created_at) VALUES (?, ?, 'ingreso', ?, ?, ?, 'Stock inicial (demo)', ?)", args: [crypto.randomUUID(), `sup-${key}`, stock, stock, userIds.admin, start] },
    ]),
    ...PRODUCTS.flatMap((p) => [
      {
        sql: 'INSERT INTO products (id, category_id, name, slug, description, price_cents, image_url, active, featured, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)',
        args: [`prod-${p.slug}`, `cat-${p.cat}`, p.name, p.slug, p.description, p.price, images[p.slug] ?? null, p.featured ? 1 : 0, start, start],
      },
      ...p.recipe.map(([sup, q]) => ({ sql: 'INSERT INTO recipe_items (product_id, supply_id, quantity) VALUES (?, ?, ?)', args: [`prod-${p.slug}`, `sup-${sup}`, q] })),
    ]),
  ]
  // Promociones DEMO
  const d = new Date(now + ECUADOR_OFFSET_MS)
  const monthStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - ECUADOR_OFFSET_MS
  const monthEnd = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - ECUADOR_OFFSET_MS
  batch.push(
    { sql: 'INSERT INTO promotions (id, title, description, discount_percent, product_id, starts_at, ends_at, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)', args: ['promo-banana', 'Martes de banana split', '15 % de descuento en el Banana split durante todo el mes (promoción de demostración).', 15, 'prod-banana-split', monthStart, monthEnd, start, start] },
    { sql: 'INSERT INTO promotions (id, title, description, discount_percent, product_id, starts_at, ends_at, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)', args: ['promo-combo', 'Combo café y waffle', 'Acompaña tu waffle con un latte frío (promoción informativa de demostración).', null, null, null, null, start, start] },
  )
  await client.batch(batch, 'write')
  console.log(`✓ ${USERS.length} usuarios, ${CATEGORIES.length} categorías, ${SUPPLIES.length} insumos, ${PRODUCTS.length} productos con receta, 2 promociones`)

  // Ventas históricas: ~120 en 14 días + algunas de hoy, siempre en el pasado.
  const productBySlug = new Map(PRODUCTS.map((p) => [p.slug, p]))
  const pop = Object.entries(POPULARITY)
  const flavors = ['vainilla', 'chocolate', 'fresa', 'mora', 'coco', 'maracuya']
  const toppings = ['topping-chispas', 'topping-salsa', 'topping-chantilly', 'topping-grageas']
  const today = ecuadorDayRange(now)
  const times: number[] = []
  for (let day = 14; day >= 1; day--) {
    const dayStart = today.start - day * 86_400_000
    const n = 6 + Math.floor(rand() * 5) + ([5, 6].includes(new Date(dayStart - ECUADOR_OFFSET_MS + 12 * 3600e3).getUTCDay()) ? 3 : 0)
    for (let i = 0; i < n; i++) times.push(dayStart + (10 + rand() * 11) * 3600e3)
  }
  const hoursSoFar = Math.max(0, (now - today.start) / 3600e3 - 10)
  for (let i = 0; i < Math.min(8, Math.floor(hoursSoFar * 1.5)); i++) times.push(today.start + (10 + rand() * hoursSoFar) * 3600e3)
  times.sort((a, b) => a - b)

  let ok = 0
  let rejected = 0
  let ref = 100000
  const invoiceIds: string[] = []
  for (const at of times.filter((t) => t < now - 60_000)) {
    const items = new Map<string, number>()
    const lines = 1 + Math.floor(rand() * 3)
    for (let l = 0; l < lines; l++) {
      const slug = weighted(pop)
      if (slug === 'cono') {
        items.set('prod-cono-de-galleta', (items.get('prod-cono-de-galleta') ?? 0) + 1)
        for (let b = 0; b < 1 + Math.floor(rand() * 2); b++) {
          const id = `prod-bola-de-${pick(flavors)}`
          items.set(id, (items.get(id) ?? 0) + 1)
        }
        if (rand() < 0.5) items.set(`prod-${pick(toppings)}`, 1)
      } else if (productBySlug.has(slug)) {
        const id = `prod-${slug}`
        items.set(id, (items.get(id) ?? 0) + (rand() < 0.25 ? 2 : 1))
      }
    }
    const base: Omit<CheckoutInput, 'payment' | 'checkoutId'> = {
      items: [...items].map(([productId, quantity]) => ({ productId, quantity })),
    }
    if (items.has('prod-banana-split') && rand() < 0.6 && at >= monthStart) base.promotionId = 'promo-banana'
    else if (rand() < 0.06) base.discount = { type: 'percent', value: 10, reason: 'Cliente frecuente (demo)' }
    if (rand() < 0.12) base.customer = { name: `Cliente demo ${ok + 1}`, idNumber: `17${String(10000000 + ok).slice(0, 8)}`, email: `cliente${ok + 1}@ejemplo.demo` }

    const r = rand()
    const checkoutId = crypto.randomUUID()
    // 5 tarjetas de prueba rechazadas; el cajero reintenta con la que aprueba (mismo checkoutId).
    if (r >= 0.55 && r < 0.85 && rejected < 5 && rand() < 0.25) {
      rejected++
      await checkout({ ...base, checkoutId, payment: { method: 'tarjeta', testCard: '0002' } }, cashierCtx(at)).catch(() => {})
    }
    let payment: CheckoutInput['payment']
    if (r < 0.55) payment = { method: 'efectivo', cashReceivedCents: 0 }
    else if (r < 0.85) payment = { method: 'tarjeta', testCard: '4242' }
    else payment = { method: 'transferencia', reference: `BP${ref++}` }
    if (payment.method === 'efectivo') {
      // El cajero recibe un billete que cubre el total (calculado con la misma función que la caja).
      const total = computeTotals({
        lines: base.items.map((i) => ({ productId: i.productId, unitPriceCents: productBySlug.get(i.productId.slice(5))!.price, quantity: i.quantity })),
        discount: base.promotionId ? { type: 'promo', percent: 15, productId: 'prod-banana-split' } : base.discount ? { type: 'percent', value: base.discount.value } : null,
        ivaRateBp: 1500,
      }).totalCents
      payment.cashReceivedCents = [500, 1000, 2000, 5000].find((b) => b >= total) ?? Math.ceil(total / 100) * 100
    }
    try {
      const res = await checkout({ ...base, checkoutId, payment }, cashierCtx(at))
      invoiceIds.push(res.body.invoiceId)
      ok++
    } catch (err) {
      console.warn('  venta omitida:', seedError(err))
    }
  }
  console.log(`✓ ${ok} ventas históricas con checkout(), ${rejected} tarjetas 0002 rechazadas`)

  // 2 anulaciones por el admin
  for (const [i, idx] of [Math.floor(invoiceIds.length * 0.3), Math.floor(invoiceIds.length * 0.7)].entries()) {
    const inv = await client.execute({ sql: 'SELECT issued_at FROM invoices WHERE id = ?', args: [invoiceIds[idx]] })
    const at = Number(inv.rows[0].issued_at) + 15 * 60_000
    await voidInvoice(invoiceIds[idx], i === 0 ? 'Cliente devolvió el pedido completo (demo)' : 'Error de digitación del cajero (demo)', adminCtx(at))
  }
  console.log('✓ 2 facturas anuladas con devolución de stock')

  // Estado final de inventario para la demo (stock bajo y casi agotado)
  for (const adj of FINAL_ADJUSTMENTS) {
    const rs = await client.execute({ sql: 'SELECT stock FROM supplies WHERE id = ?', args: [`sup-${adj.key}`] })
    const diff = adj.target - Number(rs.rows[0].stock)
    if (diff !== 0) await addMovement(`sup-${adj.key}`, { type: 'ajuste', quantity: diff, note: adj.note }, adminCtx(now - 30 * 60_000))
  }
  console.log('✓ Inventario listo: maracuyá y duraznos en stock bajo, quedan 2 bananos')
  client.close()
  console.log(`\nListo en ${((Date.now() - t0) / 1000).toFixed(1)} s. Consulta las cuentas de demostración en el README.`)
}

main().catch((err) => {
  console.error('Error de seed:', seedError(err))
  process.exit(1)
})
