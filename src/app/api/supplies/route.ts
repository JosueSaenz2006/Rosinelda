import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { supplyCreateSchema } from '@/lib/validation'
import { createSupply } from '@/server/services/inventory'
import { revalidateAll } from '@/server/revalidate'

export const POST = handler(async (req: Request) => {
  const actor = await requireRole(['admin'])
  const body = supplyCreateSchema.parse(await readJson(req))
  const id = await createSupply(body, { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json({ id }, { status: 201 })
})
