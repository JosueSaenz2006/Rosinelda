import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { voidSchema } from '@/lib/validation'
import { voidInvoice } from '@/server/services/void-invoice'
import { revalidateAll } from '@/server/revalidate'

export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  const { reason } = voidSchema.parse(await readJson(req))
  const result = await voidInvoice(id, reason, { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json(result)
})
