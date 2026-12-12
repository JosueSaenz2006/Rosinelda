import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core'

// Espejo tipado de src/server/db/migrations/0000_init.sql.
// Los CHECK, UNIQUE e índices parciales viven en el SQL (la BD se defiende sola).

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['admin', 'cajero'] }).notNull(),
  active: integer('active').notNull().default(1),
  createdAt: integer('created_at').notNull(),
})

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const products = sqliteTable('products', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => categories.id),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  priceCents: integer('price_cents').notNull(),
  imageUrl: text('image_url'),
  imagePathname: text('image_pathname'),
  active: integer('active').notNull().default(1),
  featured: integer('featured').notNull().default(0),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const supplies = sqliteTable('supplies', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  unit: text('unit', { enum: ['g', 'ml', 'unidad'] }).notNull(),
  stock: integer('stock').notNull(),
  minStock: integer('min_stock').notNull().default(0),
  active: integer('active').notNull().default(1),
  updatedAt: integer('updated_at').notNull(),
})

export const recipeItems = sqliteTable(
  'recipe_items',
  {
    productId: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    supplyId: text('supply_id').notNull().references(() => supplies.id),
    quantity: integer('quantity').notNull(),
  },
  (t) => [primaryKey({ columns: [t.productId, t.supplyId] })],
)

export const promotions = sqliteTable('promotions', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  imagePathname: text('image_pathname'),
  discountPercent: integer('discount_percent'),
  productId: text('product_id').references(() => products.id),
  startsAt: integer('starts_at'),
  endsAt: integer('ends_at'),
  active: integer('active').notNull().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const sales = sqliteTable('sales', {
  id: text('id').primaryKey(),
  checkoutId: text('checkout_id').notNull().unique(),
  userId: text('user_id').notNull().references(() => users.id),
  status: text('status', { enum: ['completada', 'anulada'] }).notNull(),
  subtotalCents: integer('subtotal_cents').notNull(),
  discountCents: integer('discount_cents').notNull().default(0),
  taxableCents: integer('taxable_cents').notNull(),
  ivaRateBp: integer('iva_rate_bp').notNull(),
  ivaCents: integer('iva_cents').notNull(),
  totalCents: integer('total_cents').notNull(),
  promotionId: text('promotion_id').references(() => promotions.id),
  discountReason: text('discount_reason'),
  createdAt: integer('created_at').notNull(),
})

export const saleItems = sqliteTable('sale_items', {
  id: text('id').primaryKey(),
  saleId: text('sale_id').notNull().references(() => sales.id),
  productId: text('product_id').notNull().references(() => products.id),
  productName: text('product_name').notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalCents: integer('line_total_cents').notNull(),
})

export const paymentAttempts = sqliteTable('payment_attempts', {
  id: text('id').primaryKey(),
  checkoutId: text('checkout_id').notNull(),
  saleId: text('sale_id').references(() => sales.id),
  userId: text('user_id').notNull().references(() => users.id),
  method: text('method', { enum: ['efectivo', 'tarjeta', 'transferencia'] }).notNull(),
  status: text('status', { enum: ['aprobado', 'rechazado', 'error'] }).notNull(),
  amountCents: integer('amount_cents').notNull(),
  cashReceivedCents: integer('cash_received_cents'),
  changeCents: integer('change_cents'),
  cardLast4: text('card_last4'),
  transferReference: text('transfer_reference'),
  reason: text('reason'),
  createdAt: integer('created_at').notNull(),
})

export const invoices = sqliteTable('invoices', {
  id: text('id').primaryKey(),
  number: integer('number').notNull().unique(),
  saleId: text('sale_id').notNull().unique().references(() => sales.id),
  customerName: text('customer_name').notNull(),
  customerIdNumber: text('customer_id_number').notNull(),
  customerEmail: text('customer_email'),
  customerAddress: text('customer_address'),
  subtotalCents: integer('subtotal_cents').notNull(),
  discountCents: integer('discount_cents').notNull(),
  ivaRateBp: integer('iva_rate_bp').notNull(),
  ivaCents: integer('iva_cents').notNull(),
  totalCents: integer('total_cents').notNull(),
  paymentMethod: text('payment_method').notNull(),
  status: text('status', { enum: ['emitida', 'anulada'] }).notNull(),
  voidReason: text('void_reason'),
  voidedBy: text('voided_by').references(() => users.id),
  voidedAt: integer('voided_at'),
  issuedAt: integer('issued_at').notNull(),
})

export const inventoryMovements = sqliteTable('inventory_movements', {
  id: text('id').primaryKey(),
  supplyId: text('supply_id').notNull().references(() => supplies.id),
  type: text('type', { enum: ['ingreso', 'venta', 'anulacion', 'ajuste'] }).notNull(),
  quantity: integer('quantity').notNull(),
  stockAfter: integer('stock_after').notNull(),
  saleId: text('sale_id').references(() => sales.id),
  userId: text('user_id').notNull().references(() => users.id),
  note: text('note'),
  createdAt: integer('created_at').notNull(),
})
