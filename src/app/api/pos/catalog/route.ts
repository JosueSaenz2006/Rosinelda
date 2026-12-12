import { NextResponse } from 'next/server'
import { handler } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { getPosCatalog } from '@/server/services/catalog'
import { getIvaRateBp } from '@/server/services/settings'
import { activePromotions } from '@/server/services/promotions'

export const GET = handler(async () => {
  await requireRole(['cajero', 'admin'])
  const now = Date.now()
  const [catalog, ivaRateBp, promos] = await Promise.all([getPosCatalog(), getIvaRateBp(), activePromotions(now)])
  return NextResponse.json({
    ...catalog,
    ivaRateBp,
    promotions: promos
      .filter((p) => p.discount_percent != null)
      .map((p) => ({ id: p.id, title: p.title, discountPercent: p.discount_percent!, productId: p.product_id, productName: p.product_name ?? null })),
  }, { headers: { 'Cache-Control': 'no-store' } })
})
