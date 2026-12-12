import { NextResponse } from 'next/server'
import { z } from 'zod'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { promotionSchema } from '@/lib/validation'
import { updatePromotion } from '@/server/services/promotions'
import { revalidateAll } from '@/server/revalidate'

const body = promotionSchema.and(z.object({ imageUrl: z.string().url().nullable().optional(), imagePathname: z.string().nullable().optional() }))

export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  await updatePromotion(id, body.parse(await readJson(req)), { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json({ ok: true })
})
