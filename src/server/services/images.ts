import 'server-only'
import sharp from 'sharp'
import { put, del } from '@vercel/blob'
import { ApiError } from '@/server/errors'
import { slugify } from '@/lib/utils'

const MAX_BYTES = 4_400_000 // límite de cuerpo de las funciones de Vercel: 4,5 MB
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

/** Recibe la foto (ya reducida en el navegador), la normaliza a WebP 1200 px y la sube a Vercel Blob. */
export async function uploadImage(file: File, folder: 'productos' | 'promociones', name: string) {
  if (!ALLOWED.includes(file.type)) throw new ApiError('VALIDACION', 'Formato no admitido: usa JPG, PNG o WebP')
  if (file.size > MAX_BYTES) throw new ApiError('VALIDACION', 'La imagen supera 4,4 MB')
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new ApiError('ERROR_INTERNO', 'Falta BLOB_READ_WRITE_TOKEN para subir imágenes')
  const input = Buffer.from(await file.arrayBuffer())
  const webp = await sharp(input).rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
  const blob = await put(`${folder}/${slugify(name) || 'imagen'}.webp`, webp, {
    access: 'public', contentType: 'image/webp', addRandomSuffix: true, cacheControlMaxAge: 60 * 60 * 24 * 365,
  })
  return { url: blob.url, pathname: blob.pathname }
}

export async function deleteImage(pathname: string | null | undefined) {
  if (!pathname || !process.env.BLOB_READ_WRITE_TOKEN) return
  try {
    await del(pathname)
  } catch (err) {
    console.warn('[blob] no se pudo borrar', pathname, err)
  }
}
