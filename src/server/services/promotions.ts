import 'server-only'
import { ApiError } from '@/server/errors'
import { all, one, run, newId, type Ctx } from './_shared'

export type PromotionRow = {
  id: string; title: string; description: string | null; image_url: string | null; image_pathname: string | null
  discount_percent: number | null; product_id: string | null; product_name?: string | null
  starts_at: number | null; ends_at: number | null; active: number; created_at: number; updated_at: number
}

const VIGENTE = 'p.active = 1 AND (p.starts_at IS NULL OR p.starts_at <= ?) AND (p.ends_at IS NULL OR p.ends_at > ?)'

export async function listPromotions(): Promise<PromotionRow[]> {
  return all<PromotionRow>(
    `SELECT p.*, pr.name AS product_name FROM promotions p LEFT JOIN products pr ON pr.id = p.product_id ORDER BY p.active DESC, p.created_at DESC`,
  )
}

/** Promociones vigentes ahora (sitio público y caja). */
export async function activePromotions(now: number): Promise<PromotionRow[]> {
  return all<PromotionRow>(
    `SELECT p.*, pr.name AS product_name FROM promotions p LEFT JOIN products pr ON pr.id = p.product_id WHERE ${VIGENTE} ORDER BY p.created_at DESC`,
    [now, now],
  )
}

export async function getActivePromotionById(id: string, now: number): Promise<PromotionRow | null> {
  return one<PromotionRow>(`SELECT p.* FROM promotions p WHERE p.id = ? AND ${VIGENTE}`, [id, now, now])
}

export type PromotionInput = {
  title: string; description?: string | null; discountPercent: number | null; productId: string | null
  startsAt: number | null; endsAt: number | null; active: boolean; imageUrl?: string | null; imagePathname?: string | null
}

export async function createPromotion(p: PromotionInput, ctx: Ctx) {
  const id = newId()
  await run(
    `INSERT INTO promotions (id, title, description, image_url, image_pathname, discount_percent, product_id, starts_at, ends_at, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, p.title, p.description ?? null, p.imageUrl ?? null, p.imagePathname ?? null, p.discountPercent, p.productId, p.startsAt, p.endsAt, p.active ? 1 : 0, ctx.now, ctx.now],
  )
  return id
}

export async function updatePromotion(id: string, p: PromotionInput, ctx: Ctx) {
  const rs = await run(
    `UPDATE promotions SET title = ?, description = ?, discount_percent = ?, product_id = ?, starts_at = ?, ends_at = ?, active = ?,
            image_url = COALESCE(?, image_url), image_pathname = COALESCE(?, image_pathname), updated_at = ? WHERE id = ?`,
    [p.title, p.description ?? null, p.discountPercent, p.productId, p.startsAt, p.endsAt, p.active ? 1 : 0, p.imageUrl ?? null, p.imagePathname ?? null, ctx.now, id],
  )
  if (rs.rowsAffected === 0) throw new ApiError('NO_ENCONTRADO', 'La promoción no existe')
}
