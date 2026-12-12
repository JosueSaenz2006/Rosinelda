import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { movementSchema } from '@/lib/validation'
import { addMovement } from '@/server/services/inventory'
import { revalidateAll } from '@/server/revalidate'

export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  const result = await addMovement(id, movementSchema.parse(await readJson(req)), { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json(result, { status: 201 })
})
