import { NextResponse } from 'next/server'
import { z } from 'zod'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { productSchema } from '@/lib/validation'
import { createProduct } from '@/server/services/catalog'
import { revalidateAll } from '@/server/revalidate'


export const POST = handler(async (req: Request) => {
  const actor = await requireRole(['admin'])
  const body = productSchema.extend({ imageUrl: z.string().url().nullable().optional(), imagePathname: z.string().nullable().optional() }).parse(await readJson(req))
  const id = await createProduct(body, { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json({ id }, { status: 201 })
})
