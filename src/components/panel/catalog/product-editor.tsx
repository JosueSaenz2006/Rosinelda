'use client'
import { useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ImagePlus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/misc'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { api } from '@/lib/api-client'
import { uploadToBlob } from '@/lib/client-image'
import { formatUSD, parseUSD, priceWithIva } from '@/lib/money'

type Cat = { id: string; name: string }
type Supply = { id: string; name: string; unit: string; active: number }
type Product = {
  id: string; name: string; category_id: string; description: string | null; price_cents: number
  image_url: string | null; image_pathname: string | null; active: number; featured: number
}
type RecipeLine = { supplyId: string; quantity: string }

export function ProductEditor({
  categories, supplies, product, recipe, ivaRateBp,
}: {
  categories: Cat[]; supplies: Supply[]; product?: Product; recipe?: { supply_id: string; quantity: number }[]; ivaRateBp: number
}) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(product?.name ?? '')
  const [categoryId, setCategoryId] = useState(product?.category_id ?? categories[0]?.id ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(product ? (product.price_cents / 100).toFixed(2) : '')
  const [active, setActive] = useState(product ? product.active === 1 : false)
  const [featured, setFeatured] = useState(product ? product.featured === 1 : false)
  const [image, setImage] = useState<{ url: string; pathname: string | null } | null>(product?.image_url ? { url: product.image_url, pathname: product.image_pathname } : null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [lines, setLines] = useState<RecipeLine[]>((recipe ?? []).map((r) => ({ supplyId: r.supply_id, quantity: String(r.quantity) })))
  const [savingRecipe, setSavingRecipe] = useState(false)

  const priceCents = parseUSD(price)
  const unitOf = (id: string) => supplies.find((s) => s.id === id)?.unit ?? ''

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadToBlob(file, name || 'producto')
      setImage({ url: res.url, pathname: res.pathname })
      toast.success('Foto subida. Guarda el producto para aplicarla.')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (name.trim().length < 2) errs.name = 'Escribe un nombre de al menos 2 letras'
    if (priceCents === null) errs.price = 'Escribe un precio válido, por ejemplo 2,50'
    if (!categoryId) errs.category = 'Elige una categoría'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    const body = {
      name: name.trim(), categoryId, description: description.trim() || null, priceCents: priceCents!, active, featured,
      ...(image && image.url !== product?.image_url ? { imageUrl: image.url, imagePathname: image.pathname } : {}),
    }
    try {
      if (product) {
        await api(`/api/products/${product.id}`, { method: 'PUT', json: body })
        toast.success('Cambios guardados')
        router.refresh()
      } else {
        const { id } = await api<{ id: string }>('/api/products', { method: 'POST', json: body })
        toast.success('Producto creado. Agrega la receta para poder activarlo.')
        router.replace(`/panel/catalogo/${id}`)
      }
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function saveRecipe() {
    if (!product) return
    const items = lines.filter((l) => l.supplyId).map((l) => ({ supplyId: l.supplyId, quantity: Math.round(Number(l.quantity.replace(',', '.'))) }))
    if (items.some((i) => !Number.isFinite(i.quantity) || i.quantity < 1)) return toast.error('Cada insumo necesita una cantidad entera mayor que cero')
    if (new Set(items.map((i) => i.supplyId)).size !== items.length) return toast.error('Hay un insumo repetido en la receta')
    setSavingRecipe(true)
    try {
      await api(`/api/products/${product.id}/recipe`, { method: 'PUT', json: { items } })
      toast.success(items.length ? 'Receta guardada' : 'Receta vacía: el producto quedó inactivo')
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSavingRecipe(false)
    }
  }

  const hasRecipe = (recipe?.length ?? 0) > 0

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-6">
        <Card className="p-6">
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field label="Nombre" error={errors.name} className="sm:col-span-2">
              {(id, d) => <Input id={id} aria-describedby={d} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />}
            </Field>
            <Field label="Categoría" error={errors.category}>
              {(id, d) => (
                <Select id={id} aria-describedby={d} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              label="Precio sin IVA (USD)"
              error={errors.price}
              hint={priceCents !== null ? `El cliente paga ${formatUSD(priceWithIva(priceCents, ivaRateBp))} con IVA ${ivaRateBp / 100} %` : undefined}
            >
              {(id, d) => <Input id={id} aria-describedby={d} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="2,50" />}
            </Field>
            <Field label="Descripción" hint="Se muestra en el menú público." className="sm:col-span-2">
              {(id, d) => <Textarea id={id} aria-describedby={d} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} />}
            </Field>
            <fieldset className="flex flex-col gap-3 sm:col-span-2">
              <legend className="sr-only">Estado</legend>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" className="size-5 accent-fresa" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <span>
                  <span className="font-semibold">Destacado</span> <span className="text-canela">· sale en la portada del sitio</span>
                </span>
              </label>
              {product && (
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" className="size-5 accent-fresa" checked={active} disabled={!hasRecipe && !active} onChange={(e) => setActive(e.target.checked)} />
                  <span>
                    <span className="font-semibold">Activo</span>{' '}
                    <span className="text-canela">· {hasRecipe ? 'se vende en la caja y aparece en el menú' : 'guarda una receta para poder activarlo'}</span>
                  </span>
                </label>
              )}
            </fieldset>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => router.push('/panel/catalogo')}>
                Volver
              </Button>
              <Button type="submit" loading={saving} disabled={uploading}>
                {product ? 'Guardar cambios' : 'Crear producto'}
              </Button>
            </div>
          </form>
        </Card>

        {product && (
          <Card className="p-6">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">Receta por porción</h2>
              <p className="text-sm text-canela">Cada venta descuenta estas cantidades del inventario.</p>
            </div>
            {lines.length === 0 && <p className="my-3 rounded-xl bg-fresa/5 p-3 text-sm text-fresa">Sin receta el producto no se puede vender.</p>}
            <ul className="mt-3 flex flex-col gap-2">
              {lines.map((l, i) => (
                <li key={i} className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`sup-${i}`}>
                    Insumo
                  </label>
                  <Select id={`sup-${i}`} value={l.supplyId} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, supplyId: e.target.value } : x)))} className="flex-1">
                    <option value="">Elige un insumo</option>
                    {supplies.map((s) => (
                      <option key={s.id} value={s.id} disabled={!s.active && s.id !== l.supplyId}>
                        {s.name}
                        {!s.active ? ' (inactivo)' : ''}
                      </option>
                    ))}
                  </Select>
                  <label className="sr-only" htmlFor={`qty-${i}`}>
                    Cantidad
                  </label>
                  <Input id={`qty-${i}`} inputMode="numeric" value={l.quantity} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} className="w-24 text-right tabular" />
                  <span className="w-16 text-sm text-canela">{unitOf(l.supplyId) === 'unidad' ? 'unid.' : unitOf(l.supplyId)}</span>
                  <Button type="button" variant="ghost" size="sm" aria-label="Quitar insumo" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <Button type="button" variant="outline" onClick={() => setLines((ls) => [...ls, { supplyId: '', quantity: '1' }])} disabled={lines.length >= 20}>
                Agregar insumo
              </Button>
              <Button type="button" onClick={saveRecipe} loading={savingRecipe}>
                Guardar receta
              </Button>
            </div>
          </Card>
        )}
      </div>

      <Card className="h-fit p-6">
        <h2 className="mb-3 font-bold">Foto</h2>
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-vainilla-50">
          {image ? (
            <Image src={image.url} alt={`Foto de ${name || 'producto'}`} fill sizes="320px" className="object-cover" />
          ) : (
            <div className="grid size-full place-items-center p-6 text-center text-sm text-canela">Sin foto. Se muestra un fondo de color en la caja y el menú.</div>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} aria-label="Elegir foto" />
        <Button type="button" variant="outline" className="mt-3 w-full" loading={uploading} onClick={() => fileRef.current?.click()}>
          <ImagePlus className="size-4" aria-hidden /> {image ? 'Cambiar foto' : 'Subir foto'}
        </Button>
        <p className="mt-2 text-xs text-canela">JPG, PNG o WebP. Se reduce en tu navegador y se guarda en Vercel Blob como WebP de 1200 px.</p>
      </Card>
    </div>
  )
}
