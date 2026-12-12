import { NextResponse } from 'next/server'
import { z } from 'zod'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { promotionSchema } from '@/lib/validation'
import { createPromotion } from '@/server/services/promotions'
import { revalidateAll } from '@/server/revalidate'

const promoBody = promotionSchema.and(z.object({ imageUrl: z.string().url().nullable().optional(), imagePathname: z.string().nullable().optional() }))

export const POST = handler(async (req: Request) => {
  const actor = await requireRole(['admin'])
  const id = await createPromotion(promoBody.parse(await readJson(req)), { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json({ id }, { status: 201 })
})
