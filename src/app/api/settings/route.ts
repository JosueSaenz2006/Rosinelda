import { NextResponse } from 'next/server'
import { handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { settingsSchema } from '@/lib/validation'
import { updateSettings } from '@/server/services/settings'
import { revalidateAll } from '@/server/revalidate'

export const PUT = handler(async (req: Request) => {
  await requireRole(['admin'])
  const patch = settingsSchema.parse(await readJson(req))
  await updateSettings(patch, Date.now())
  revalidateAll()
  return NextResponse.json({ ok: true })
})
