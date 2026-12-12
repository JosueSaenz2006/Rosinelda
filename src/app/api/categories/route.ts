import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { categorySchema } from '@/lib/validation'
import { createCategory } from '@/server/services/catalog'
import { revalidateAll } from '@/server/revalidate'

export const POST = handler(async (req: Request) => {
  await requireRole(['admin'])
  const { name, sortOrder } = categorySchema.parse(await readJson(req))
  const id = await createCategory(name, sortOrder)
  revalidateAll()
  return NextResponse.json({ id }, { status: 201 })
})
