import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { supplySchema } from '@/lib/validation'
import { updateSupply } from '@/server/services/inventory'
import { revalidateAll } from '@/server/revalidate'

export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  await updateSupply(id, supplySchema.parse(await readJson(req)), { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json({ ok: true })
})
