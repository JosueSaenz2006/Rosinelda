'use client'
import { useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ImagePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { api } from '@/lib/api-client'
import { uploadToBlob } from '@/lib/client-image'
import { ecuadorDateKey, ecuadorDateStart } from '@/lib/dates'

export type PromoValue = {
  id: string; title: string; description: string | null; discount_percent: number | null; product_id: string | null
  starts_at: number | null; ends_at: number | null; active: number; image_url: string | null
}

export function PromotionFormButton({ promo, products }: { promo?: PromoValue; products: { id: string; name: string }[] }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(promo?.title ?? '')
  const [description, setDescription] = useState(promo?.description ?? '')
  const [percent, setPercent] = useState(promo?.discount_percent ? String(promo.discount_percent) : '')
  const [productId, setProductId] = useState(promo?.product_id ?? '')
  const [from, setFrom] = useState(promo?.starts_at ? ecuadorDateKey(promo.starts_at) : '')
  const [to, setTo] = useState(promo?.ends_at ? ecuadorDateKey(promo.ends_at - 1) : '')
  const [active, setActive] = useState(promo ? promo.active === 1 : true)
  const [image, setImage] = useState<{ url: string; pathname: string | null } | null>(promo?.image_url ? { url: promo.image_url, pathname: null } : null)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const r = await uploadToBlob(file, title || 'promocion', 'promociones')
      setImage(r)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const pct = percent.trim() ? Number(percent) : null
    if (title.trim().length < 3) return setError('Escribe un título de al menos 3 letras')
    if (pct !== null && (!Number.isInteger(pct) || pct < 1 || pct > 100)) return setError('El descuento es un entero entre 1 y 100')
    const startsAt = from ? ecuadorDateStart(from) : null
    const endsAt = to ? ecuadorDateStart(to) + 86_400_000 : null
    if (startsAt && endsAt && endsAt <= startsAt) return setError('La fecha final debe ser posterior a la inicial')
    setError(undefined)
    setBusy(true)
    const body = {
      title: title.trim(), description: description.trim() || null, discountPercent: pct, productId: productId || null, startsAt, endsAt, active,
      ...(image?.pathname ? { imageUrl: image.url, imagePathname: image.pathname } : {}),
    }
    try {
      if (promo) await api(`/api/promotions/${promo.id}`, { method: 'PUT', json: body })
      else await api('/api/promotions', { method: 'POST', json: body })
      toast.success(promo ? 'Promoción actualizada' : 'Promoción creada')
      setOpen(false)
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant={promo ? 'outline' : 'primary'} size={promo ? 'sm' : 'md'} onClick={() => setOpen(true)}>
        {promo ? 'Editar' : 'Nueva promoción'}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={promo ? 'Editar promoción' : 'Nueva promoción'} description="Se muestra en el sitio público mientras esté vigente. Si tiene porcentaje, la caja puede aplicarla." className="max-w-2xl">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Título" className="sm:col-span-2">
            {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} autoFocus />}
          </Field>
          <Field label="Descripción" className="sm:col-span-2">
            {(id) => <Textarea id={id} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} className="min-h-20" />}
          </Field>
          <Field label="Descuento (%)" hint="Vacío: solo es un anuncio.">
            {(id, d) => <Input id={id} aria-describedby={d} inputMode="numeric" value={percent} onChange={(e) => setPercent(e.target.value)} placeholder="10" />}
          </Field>
          <Field label="Aplica a" hint="Sin producto, el descuento es sobre todo el pedido.">
            {(id, d) => (
              <Select id={id} aria-describedby={d} value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">Todo el pedido</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Desde" hint="Vacío: desde ya.">
            {(id, d) => <Input id={id} aria-describedby={d} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}
          </Field>
          <Field label="Hasta (incluido)" hint="Vacío: sin fecha de fin.">
            {(id, d) => <Input id={id} aria-describedby={d} type="date" value={to} onChange={(e) => setTo(e.target.value)} />}
          </Field>
          <div className="flex items-center gap-3 sm:col-span-2">
            <div className="relative size-16 overflow-hidden rounded-xl bg-vainilla-50">{image && <Image src={image.url} alt="" fill sizes="64px" className="object-cover" />}</div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} aria-label="Elegir imagen de la promoción" />
            <Button type="button" variant="outline" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" aria-hidden /> {image ? 'Cambiar imagen' : 'Subir imagen'}
            </Button>
          </div>
          <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
            <input type="checkbox" className="size-5 accent-fresa" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span className="font-semibold">Activa</span>
          </label>
          {error && (
            <p className="text-sm text-fresa sm:col-span-2" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={busy} disabled={uploading}>
              {promo ? 'Guardar cambios' : 'Crear promoción'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
