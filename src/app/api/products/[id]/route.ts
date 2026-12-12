import { NextResponse } from 'next/server'
import { z } from 'zod'
import { ApiError, handler, readJson } from '@/server/errors'
import { requireRole } from '@/server/auth/require-role'
import { productSchema } from '@/lib/validation'
import { getProduct, updateProduct } from '@/server/services/catalog'
import { deleteImage } from '@/server/services/images'
import { revalidateAll } from '@/server/revalidate'

const bodySchema = productSchema.extend({ imageUrl: z.string().url().nullable().optional(), imagePathname: z.string().nullable().optional() })

export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  const body = bodySchema.parse(await readJson(req))
  const { previousImagePathname } = await updateProduct(id, body, { userId: actor.id, now: Date.now() })
  if (previousImagePathname && previousImagePathname !== body.imagePathname) await deleteImage(previousImagePathname)
  revalidateAll()
  return NextResponse.json({ ok: true })
})

/** Cambio parcial (p. ej. solo el precio). Mismo control de rol que PUT: el cajero recibe 403. */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const actor = await requireRole(['admin'])
  const { id } = await params
  const patch = bodySchema.partial().parse(await readJson(req))
  const current = await getProduct(id)
  if (!current) throw new ApiError('NO_ENCONTRADO', 'El producto no existe')
  const p = current.product
  const merged = bodySchema.parse({
    name: p.name,
    categoryId: p.category_id,
    description: p.description,
    priceCents: p.price_cents,
    active: p.active === 1,
    featured: p.featured === 1,
    ...patch,
  })
  const { previousImagePathname } = await updateProduct(id, merged, { userId: actor.id, now: Date.now() })
  if (previousImagePathname && previousImagePathname !== merged.imagePathname) await deleteImage(previousImagePathname)
  revalidateAll()
  return NextResponse.json({ ok: true })
})
