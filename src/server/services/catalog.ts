import 'server-only'
import { ApiError } from '@/server/errors'
import { slugify } from '@/lib/utils'
import { maxServings, type RecipeItem } from '@/lib/recipes'
import { all, one, run, newId, getClientBatch, type Ctx } from './_shared'

export type Category = { id: string; name: string; slug: string; sort_order: number }
export type ProductRow = {
  id: string; category_id: string; category_name: string; name: string; slug: string; description: string | null
  price_cents: number; image_url: string | null; image_pathname: string | null; active: number; featured: number
  recipe_count: number; created_at: number; updated_at: number
}

export async function listCategories(): Promise<Category[]> {
  return all<Category>('SELECT id, name, slug, sort_order FROM categories ORDER BY sort_order, name')
}

export async function createCategory(name: string, sortOrder: number) {
  const id = newId()
  try {
    await run('INSERT INTO categories (id, name, slug, sort_order) VALUES (?, ?, ?, ?)', [id, name, slugify(name), sortOrder])
  } catch {
    throw new ApiError('CONFLICTO', 'Ya existe una categoría con ese nombre')
  }
  return id
}

const PRODUCT_SELECT = `SELECT p.*, c.name AS category_name,
  (SELECT COUNT(*) FROM recipe_items r WHERE r.product_id = p.id) AS recipe_count
  FROM products p JOIN categories c ON c.id = p.category_id`

export async function listProductsAdmin(f: { q?: string; categoryId?: string } = {}): Promise<ProductRow[]> {
  const where: string[] = []
  const args: string[] = []
  if (f.q) { where.push('p.name LIKE ?'); args.push(`%${f.q}%`) }
  if (f.categoryId) { where.push('p.category_id = ?'); args.push(f.categoryId) }
  return all<ProductRow>(`${PRODUCT_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.sort_order, p.name`, args)
}

export async function getProduct(id: string) {
  const product = await one<ProductRow>(`${PRODUCT_SELECT} WHERE p.id = ?`, [id])
  if (!product) return null
  const recipe = await all<{ supply_id: string; name: string; unit: string; quantity: number }>(
    'SELECT r.supply_id, s.name, s.unit, r.quantity FROM recipe_items r JOIN supplies s ON s.id = r.supply_id WHERE r.product_id = ? ORDER BY s.name',
    [id],
  )
  return { product, recipe }
}

export type ProductInput = {
  name: string; categoryId: string; description?: string | null; priceCents: number; active: boolean; featured: boolean
  imageUrl?: string | null; imagePathname?: string | null
}

async function uniqueSlug(name: string, excludeId?: string) {
  const base = slugify(name) || 'producto'
  let slug = base
  for (let i = 2; ; i++) {
    const hit = await one<{ id: string }>('SELECT id FROM products WHERE slug = ? AND id <> ?', [slug, excludeId ?? ''])
    if (!hit) return slug
    slug = `${base}-${i}`
  }
}

export async function createProduct(p: ProductInput, ctx: Ctx) {
  // Un producto nuevo nace inactivo si no tiene receta: no se puede vender sin descontar inventario.
  const id = newId()
  await run(
    `INSERT INTO products (id, category_id, name, slug, description, price_cents, image_url, image_pathname, active, featured, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    [id, p.categoryId, p.name, await uniqueSlug(p.name), p.description ?? null, p.priceCents, p.imageUrl ?? null, p.imagePathname ?? null, p.featured ? 1 : 0, ctx.now, ctx.now],
  )
  return id
}

export async function updateProduct(id: string, p: ProductInput, ctx: Ctx) {
  const current = await getProduct(id)
  if (!current) throw new ApiError('NO_ENCONTRADO', 'El producto no existe')
  if (p.active && current.recipe.length === 0) {
    throw new ApiError('VALIDACION', 'Agrega la receta antes de activar el producto (sin receta no descuenta inventario)')
  }
  await run(
    `UPDATE products SET category_id = ?, name = ?, slug = ?, description = ?, price_cents = ?, active = ?, featured = ?,
            image_url = COALESCE(?, image_url), image_pathname = COALESCE(?, image_pathname), updated_at = ? WHERE id = ?`,
    [p.categoryId, p.name, await uniqueSlug(p.name, id), p.description ?? null, p.priceCents, p.active ? 1 : 0, p.featured ? 1 : 0, p.imageUrl ?? null, p.imagePathname ?? null, ctx.now, id],
  )
  return { previousImagePathname: p.imagePathname ? current.product.image_pathname : null }
}

/** Reemplaza la receta completa. Si queda vacía, el producto se desactiva. */
export async function setRecipe(productId: string, items: { supplyId: string; quantity: number }[], ctx: Ctx) {
  const exists = await one<{ id: string }>('SELECT id FROM products WHERE id = ?', [productId])
  if (!exists) throw new ApiError('NO_ENCONTRADO', 'El producto no existe')
  await getClientBatch([
    { sql: 'DELETE FROM recipe_items WHERE product_id = ?', args: [productId] },
    ...items.map((i) => ({ sql: 'INSERT INTO recipe_items (product_id, supply_id, quantity) VALUES (?, ?, ?)', args: [productId, i.supplyId, i.quantity] })),
    ...(items.length === 0 ? [{ sql: 'UPDATE products SET active = 0, updated_at = ? WHERE id = ?', args: [ctx.now, productId] }] : []),
  ])
}

export type PosProduct = {
  id: string; name: string; categoryId: string; categoryName: string; priceCents: number; imageUrl: string | null
  servings: number; featured: boolean
}

/** Catálogo para la caja: activos, con cuántas unidades se pueden preparar con el stock actual. */
export async function getPosCatalog(): Promise<{ categories: Category[]; products: PosProduct[] }> {
  const [categories, products, recipes, stock] = await Promise.all([
    listCategories(),
    all<{ id: string; name: string; category_id: string; category_name: string; price_cents: number; image_url: string | null; featured: number }>(
      `SELECT p.id, p.name, p.category_id, c.name AS category_name, p.price_cents, p.image_url, p.featured
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.active = 1 ORDER BY c.sort_order, p.featured DESC, p.name`,
    ),
    all<{ product_id: string; supply_id: string; quantity: number }>('SELECT product_id, supply_id, quantity FROM recipe_items'),
    all<{ id: string; stock: number }>('SELECT id, stock FROM supplies WHERE active = 1'),
  ])
  const stockMap = new Map(stock.map((s) => [s.id, s.stock]))
  const byProduct = new Map<string, RecipeItem[]>()
  for (const r of recipes) {
    const item = { productId: r.product_id, supplyId: r.supply_id, quantity: r.quantity }
    byProduct.set(r.product_id, [...(byProduct.get(r.product_id) ?? []), item])
  }
  return {
    categories,
    products: products.map((p) => ({
      id: p.id, name: p.name, categoryId: p.category_id, categoryName: p.category_name, priceCents: p.price_cents,
      imageUrl: p.image_url, featured: p.featured === 1, servings: maxServings(byProduct.get(p.id) ?? [], stockMap),
    })),
  }
}

export type PublicProduct = { id: string; name: string; slug: string; description: string | null; price_cents: number; image_url: string | null; featured: number; category_id: string }

export async function getPublicMenu() {
  const [categories, products] = await Promise.all([
    listCategories(),
    all<PublicProduct>(
      'SELECT id, name, slug, description, price_cents, image_url, featured, category_id FROM products WHERE active = 1 ORDER BY featured DESC, name',
    ),
  ])
  return categories.map((c) => ({ ...c, products: products.filter((p) => p.category_id === c.id) })).filter((c) => c.products.length > 0)
}

export async function getFeaturedProducts(limit = 6) {
  return all<PublicProduct>(
    'SELECT id, name, slug, description, price_cents, image_url, featured, category_id FROM products WHERE active = 1 AND image_url IS NOT NULL ORDER BY featured DESC, name LIMIT ?',
    [limit],
  )
}
