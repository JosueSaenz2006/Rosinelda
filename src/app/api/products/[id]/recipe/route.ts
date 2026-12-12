import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { recipeSchema } from '@/lib/validation'
import { setRecipe } from '@/server/services/catalog'
import { revalidateAll } from '@/server/revalidate'

export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  const { items } = recipeSchema.parse(await readJson(req))
  await setRecipe(id, items, { userId: actor.id, now: Date.now() })
  revalidateAll()
  return NextResponse.json({ ok: true })
})
