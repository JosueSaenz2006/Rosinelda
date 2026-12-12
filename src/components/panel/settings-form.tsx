'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/misc'
import { Field, Input, Textarea } from '@/components/ui/field'
import { api } from '@/lib/api-client'

type S = Record<string, string>

export function SettingsForm({ initial }: { initial: S }) {
  const router = useRouter()
  const [v, setV] = useState<S>({ ...initial, iva_percent: String(Number(initial.iva_rate_bp) / 100) })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const pct = Number(v.iva_percent.replace(',', '.'))
    if (!Number.isFinite(pct) || pct < 0 || pct > 50) return setError('El IVA debe estar entre 0 y 50 %')
    setError(undefined)
    setBusy(true)
    const { iva_percent: _ignored, ...rest } = v
    void _ignored
    try {
      await api('/api/settings', { method: 'PUT', json: { ...rest, iva_rate_bp: Math.round(pct * 100) } })
      toast.success('Configuración guardada')
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="text-lg font-bold sm:col-span-2">Facturación</h2>
        <Field label="Tarifa de IVA (%)" hint="Se aplica a las ventas nuevas. Las facturas emitidas guardan su propia tarifa.">
          {(id, d) => <Input id={id} aria-describedby={d} inputMode="decimal" value={v.iva_percent} onChange={set('iva_percent')} />}
        </Field>
        <Field label="Nombre del negocio">{(id) => <Input id={id} value={v.business_name} onChange={set('business_name')} maxLength={80} />}</Field>
      </Card>
      <Card className="grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="text-lg font-bold sm:col-span-2">Sitio público</h2>
        <Field label="Frase bajo el nombre" className="sm:col-span-2">
          {(id) => <Input id={id} value={v.tagline} onChange={set('tagline')} maxLength={140} />}
        </Field>
        <Field label="Quiénes somos" className="sm:col-span-2">
          {(id) => <Textarea id={id} value={v.about} onChange={set('about')} maxLength={1200} />}
        </Field>
        <Field label="Dirección">{(id) => <Input id={id} value={v.address} onChange={set('address')} maxLength={200} />}</Field>
        <Field label="Horario">{(id) => <Input id={id} value={v.opening_hours} onChange={set('opening_hours')} maxLength={300} />}</Field>
        <Field label="Teléfono">{(id) => <Input id={id} value={v.phone} onChange={set('phone')} maxLength={40} />}</Field>
        <Field label="WhatsApp">{(id) => <Input id={id} value={v.whatsapp} onChange={set('whatsapp')} maxLength={40} />}</Field>
        <Field label="Instagram (enlace)">{(id) => <Input id={id} value={v.instagram} onChange={set('instagram')} maxLength={120} />}</Field>
        <Field label="Facebook (enlace)">{(id) => <Input id={id} value={v.facebook} onChange={set('facebook')} maxLength={120} />}</Field>
        <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
          <input
            type="checkbox"
            className="size-5 accent-fresa"
            checked={v.demo_notice === '1'}
            onChange={(e) => setV((s) => ({ ...s, demo_notice: e.target.checked ? '1' : '0' }))}
          />
          <span>
            <span className="font-semibold">Mostrar aviso de datos de demostración</span>{' '}
            <span className="text-canela">· desactívalo cuando cargues los datos reales del local</span>
          </span>
        </label>
      </Card>
      {error && (
        <p className="text-sm text-fresa" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={busy}>
          Guardar configuración
        </Button>
      </div>
    </form>
  )
}
