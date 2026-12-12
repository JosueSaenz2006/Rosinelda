import { NextResponse } from 'next/server'
import { ApiError, handler } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { uploadImage } from '@/server/services/images'

export const POST = handler(async (req: Request) => {
  await requireRole(['admin'])
  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  const folder = form?.get('folder') === 'promociones' ? 'promociones' : 'productos'
  const name = String(form?.get('name') ?? 'imagen')
  if (!(file instanceof File)) throw new ApiError('VALIDACION', 'Adjunta una imagen')
  const result = await uploadImage(file, folder, name)
  return NextResponse.json(result, { status: 201 })
})
