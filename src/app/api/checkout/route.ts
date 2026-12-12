import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { checkoutSchema } from '@/lib/validation'
import { checkout } from '@/server/services/checkout'
import { revalidateAll } from '@/server/revalidate'

export const POST = handler(async (req: Request) => {
  const actor = await requireRole(['cajero', 'admin'])
  const input = checkoutSchema.parse(await readJson(req))
  const { status, body } = await checkout(input, { userId: actor.id, now: Date.now() })
  if (status === 201) revalidateAll()
  return NextResponse.json(body, { status })
})
