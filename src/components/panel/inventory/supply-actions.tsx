'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/field'
import { api } from '@/lib/api-client'
import { formatQty } from '@/lib/recipes'

type Supply = { id: string; name: string; unit: string; stock: number; min_stock: number; active: number }

const UNIT_HINT: Record<string, string> = { g: 'en gramos', ml: 'en mililitros', unidad: 'en unidades' }

function toInt(v: string) {
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? Math.round(n) : NaN
}

export function MovementButton({ supply, type }: { supply: Supply; type: 'ingreso' | 'ajuste' }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [qty, setQty] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<{ qty?: string; note?: string }>({})
  const n = toInt(qty)
  const after = Number.isFinite(n) ? supply.stock + n : null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!Number.isFinite(n) || n === 0) errs.qty = 'Escribe una cantidad distinta de cero'
    else if (type === 'ingreso' && n < 0) errs.qty = 'Un ingreso suma stock; usa un ajuste para restar'
    else if (after !== null && after < 0) errs.qty = `Solo hay ${formatQty(supply.stock, supply.unit)}. Reduce la cantidad que quieres retirar.`
    if (type === 'ajuste' && note.trim().length < 3) errs.note = 'Explica el ajuste (merma, conteo físico…)'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await api(`/api/supplies/${supply.id}/movements`, { method: 'POST', json: { type, quantity: n, note: note.trim() || undefined } })
      toast.success(`${type === 'ingreso' ? 'Ingreso' : 'Ajuste'} registrado en ${supply.name}`)
      setOpen(false)
      setQty('')
      setNote('')
      router.refresh()
    } catch (err) {
      setErrors({ qty: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant={type === 'ingreso' ? 'secondary' : 'ghost'} size="sm" onClick={() => { setErrors({}); setOpen(true) }}>
        {type === 'ingreso' ? 'Ingreso' : 'Ajuste'}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`${type === 'ingreso' ? 'Registrar ingreso' : 'Ajustar stock'} · ${supply.name}`}
        description={`Stock actual: ${formatQty(supply.stock, supply.unit)}`}
      >
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Field
            label={type === 'ingreso' ? `Cantidad que entra ${UNIT_HINT[supply.unit]}` : `Cantidad a sumar o restar ${UNIT_HINT[supply.unit]}`}
            error={errors.qty}
            hint={after !== null && !errors.qty ? `Quedará en ${formatQty(after, supply.unit)}` : type === 'ajuste' ? 'Usa un número negativo para restar, por ejemplo -500' : undefined}
          >
            {(id, d) => <Input id={id} aria-describedby={d} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />}
          </Field>
          <Field label={type === 'ajuste' ? 'Motivo' : 'Nota (opcional)'} error={errors.note}>
            {(id, d) => <Input id={id} aria-describedby={d} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={type === 'ingreso' ? 'Proveedor o factura de compra' : 'Conteo físico del cierre'} />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={busy}>
              {type === 'ingreso' ? 'Registrar ingreso' : 'Guardar ajuste'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}

export function SupplyFormButton({ supply }: { supply?: Supply }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(supply?.name ?? '')
  const [unit, setUnit] = useState(supply?.unit ?? 'g')
  const [stock, setStock] = useState('0')
  const [min, setMin] = useState(String(supply?.min_stock ?? 0))
  const [active, setActive] = useState(supply ? supply.active === 1 : true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const minStock = toInt(min)
    const st = toInt(stock)
    if (name.trim().length < 2) return setError('Escribe un nombre de al menos 2 letras')
    if (!Number.isFinite(minStock) || minStock < 0 || (!supply && (!Number.isFinite(st) || st < 0))) return setError('Las cantidades deben ser números enteros positivos')
    setError(undefined)
    setBusy(true)
    try {
      if (supply) await api(`/api/supplies/${supply.id}`, { method: 'PUT', json: { name: name.trim(), unit, minStock, active } })
      else await api('/api/supplies', { method: 'POST', json: { name: name.trim(), unit, minStock, active, stock: st } })
      toast.success(supply ? 'Insumo actualizado' : 'Insumo creado')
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
      <Button variant={supply ? 'ghost' : 'primary'} size={supply ? 'sm' : 'md'} onClick={() => setOpen(true)}>
        {supply ? 'Editar' : 'Nuevo insumo'}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={supply ? `Editar ${supply.name}` : 'Nuevo insumo'} description={supply ? 'El stock solo cambia con ingresos, ajustes o ventas.' : undefined}>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Nombre" className="sm:col-span-2">
            {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />}
          </Field>
          <Field label="Unidad">
            {(id) => (
              <Select id={id} value={unit} onChange={(e) => setUnit(e.target.value)} disabled={!!supply && supply.stock > 0}>
                <option value="g">Gramos (g)</option>
                <option value="ml">Mililitros (ml)</option>
                <option value="unidad">Unidades</option>
              </Select>
            )}
          </Field>
          <Field label="Stock mínimo" hint="Bajo este valor aparece la alerta.">
            {(id, d) => <Input id={id} aria-describedby={d} inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} />}
          </Field>
          {!supply && (
            <Field label="Stock inicial" hint="Se registra como ingreso.">
              {(id, d) => <Input id={id} aria-describedby={d} inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} />}
            </Field>
          )}
          <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
            <input type="checkbox" className="size-5 accent-fresa" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span className="font-semibold">Activo</span>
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
            <Button type="submit" loading={busy}>
              {supply ? 'Guardar cambios' : 'Crear insumo'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
