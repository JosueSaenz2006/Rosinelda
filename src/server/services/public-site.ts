import 'server-only'
import { ecuadorLastDays } from '@/lib/dates'
import { all } from './_shared'
import { getFeaturedProducts, getPublicMenu, type PublicProduct } from './catalog'
import { activePromotions, type PromotionRow } from './promotions'
import { getSettings, DEFAULT_SETTINGS, type Settings } from './settings'

export type HeladoDelDia = { id: string; name: string; description: string | null; image_url: string | null; price_cents: number; qty: number }

/** Sabor más vendido de los últimos 7 días (ventas completadas). */
export async function heladoDelDia(now = Date.now()): Promise<HeladoDelDia | null> {
  const { start, end } = ecuadorLastDays(7, now)
  const rows = await all<HeladoDelDia>(
    `SELECT p.id, p.name, p.description, p.image_url, p.price_cents, SUM(si.quantity) AS qty
       FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id JOIN categories c ON c.id = p.category_id
      WHERE c.slug = 'sabores' AND p.active = 1 AND s.status = 'completada' AND s.created_at >= ? AND s.created_at < ?
      GROUP BY p.id ORDER BY qty DESC LIMIT 1`,
    [start, end],
  )
  return rows[0] ?? null
}

/**
 * Las páginas públicas se regeneran cada 60 s. Si la base aún no está lista (primer build en Vercel antes de migrar),
 * se muestra la versión vacía en lugar de romper el build; la siguiente regeneración ya trae los datos.
 */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    console.error('[sitio] no se pudo leer la base', err)
    return fallback
  }
}

export async function getHomeData() {
  const now = Date.now()
  const [settings, featured, promos, helado, cover] = await Promise.all([
    safe<Settings>(getSettings, DEFAULT_SETTINGS),
    safe<PublicProduct[]>(() => getFeaturedProducts(6), []),
    safe<PromotionRow[]>(() => activePromotions(now), []),
    safe<HeladoDelDia | null>(() => heladoDelDia(now), null),
    safe(() => all<{ name: string; image_url: string }>(
      `SELECT name, image_url FROM products WHERE active = 1 AND image_url IS NOT NULL
       ORDER BY CASE slug WHEN 'copa-rosinelda' THEN 1 WHEN 'fresas-con-crema' THEN 2
                          WHEN 'granizado-de-sabores' THEN 3 ELSE 4 END, featured DESC, name LIMIT 3`,
    ), []),
  ])
  return { settings, featured, promos, helado, cover, ivaRateBp: Number(settings.iva_rate_bp) }
}

export async function getMenuData() {
  const [settings, menu, promos] = await Promise.all([
    safe<Settings>(getSettings, DEFAULT_SETTINGS),
    safe(getPublicMenu, []),
    safe<PromotionRow[]>(() => activePromotions(Date.now()), []),
  ])
  return { settings, menu, promos, ivaRateBp: Number(settings.iva_rate_bp) }
}
