/**
 * pnpm images:prepare — sube las fotos del catálogo (public/products/*.webp, ya optimizadas a 1200 px)
 * a Vercel Blob y escribe scripts/image-map.json. Después corre `pnpm db:seed` para que los productos apunten a Blob.
 * Requiere BLOB_READ_WRITE_TOKEN en .env.local. Sin token, el seed usa las rutas locales /products/<slug>.webp.
 */
import fs from 'node:fs'
import path from 'node:path'
import { put } from '@vercel/blob'

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error('Falta BLOB_READ_WRITE_TOKEN. Cópialo desde Vercel → Storage → Blob → .env.local')
    process.exit(1)
  }
  const dir = path.join(process.cwd(), 'public/products')
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.webp'))
  const map: Record<string, { url: string; pathname: string }> = {}
  for (const f of files) {
    const slug = f.replace('.webp', '')
    const blob = await put(`productos/${f}`, fs.readFileSync(path.join(dir, f)), {
      access: 'public', contentType: 'image/webp', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 * 60 * 24 * 365,
    })
    map[slug] = { url: blob.url, pathname: blob.pathname }
    console.log(`✓ ${slug} → ${blob.url}`)
  }
  fs.writeFileSync(path.join(process.cwd(), 'scripts/image-map.json'), JSON.stringify(map, null, 2) + '\n')
  console.log(`${files.length} fotos subidas. Ahora corre: pnpm db:seed`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
