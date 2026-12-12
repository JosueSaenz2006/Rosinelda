'use client'
import { useEffect, useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { formatUSD, parseUSD } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { DiscountState, PosPromotion } from './types'

export function DiscountDialog({
  open,
  onClose,
  promotions,
  cartProductIds,
  subtotalCents,
  current,
  onApply,
}: {
  open: boolean
  onClose: () => void
  promotions: PosPromotion[]
  cartProductIds: string[]
  subtotalCents: number
  current: DiscountState
  onApply: (d: DiscountState) => void
}) {
  const [mode, setMode] = useState<'promo' | 'percent' | 'amount'>('promo')
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(null)
      setMode(promotions.length ? 'promo' : 'percent')
    }
  }, [open, promotions.length])

  const applicable = promotions.filter((p) => p.productId === null || cartProductIds.includes(p.productId))

  function applyManual(e: React.FormEvent) {
    e.preventDefault()
    const v = mode === 'percent' ? Number(value) : parseUSD(value)
    if (!v || v <= 0 || (mode === 'percent' && (v > 100 || !Number.isInteger(v)))) return setError(mode === 'percent' ? 'Escribe un porcentaje entero entre 1 y 100.' : 'Escribe un monto mayor a cero.')
    if (reason.trim().length < 3) return setError('Indica el motivo del descuento (queda en la factura).')
    if (mode === 'promo') return
    onApply({ kind: mode, value: v, reason: reason.trim() })
    setValue('')
    setReason('')
  }

  return (
    <Dialog open={open} onClose={onClose} title="Promoción o descuento" description="Una sola por venta. El descuento se aplica antes del IVA.">
      <div className="mb-4 grid grid-cols-3 gap-2" role="group" aria-label="Tipo de descuento">
        {(
          [
            ['promo', 'Promoción'],
            ['percent', 'Porcentaje'],
            ['amount', 'Monto'],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            aria-pressed={mode === k}
            onClick={() => setMode(k)}
            className={cn('min-h-11 rounded-xl border text-sm font-semibold', mode === k ? 'border-cacao bg-cacao text-white' : 'border-cacao/15')}
          >
            {l}
          </button>
        ))}
      </div>
      {mode === 'promo' ? (
        applicable.length === 0 ? (
          <p className="rounded-2xl bg-vainilla-50 p-4 text-sm text-canela">
            {promotions.length === 0 ? 'No hay promociones con descuento vigentes.' : 'Ninguna promoción vigente aplica a los productos del pedido.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {applicable.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => onApply({ kind: 'promo', promotionId: p.id })}
                  className={cn(
                    'flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 text-left hover:border-cacao/40',
                    current.kind === 'promo' && current.promotionId === p.id ? 'border-fresa' : 'border-cacao/15',
                  )}
                >
                  <span className="rounded-full bg-mango px-2.5 py-1 text-sm font-bold">−{p.discountPercent} %</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{p.title}</span>
                    <span className="text-sm text-canela">{p.productName ? `En ${p.productName}` : 'En todo el pedido'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <form onSubmit={applyManual} className="flex flex-col gap-3">
          <Field label={mode === 'percent' ? 'Porcentaje' : 'Monto en dólares'} hint={mode === 'amount' ? `Máximo ${formatUSD(subtotalCents)} (el subtotal)` : undefined}>
            {(id, d) => <Input id={id} aria-describedby={d} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={mode === 'percent' ? '10' : '1,00'} autoFocus />}
          </Field>
          <Field label="Motivo">{(id) => <Input id={id} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej. Cliente frecuente" maxLength={120} />}</Field>
          {error && (
            <p role="alert" className="text-sm text-fresa">
              {error}
            </p>
          )}
          <Button type="submit">Aplicar descuento</Button>
        </form>
      )}
    </Dialog>
  )
}
