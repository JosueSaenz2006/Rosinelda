'use client'
import { useEffect, useRef, useState } from 'react'
import { Banknote, ChevronDown, CreditCard, Landmark } from 'lucide-react'
import { api, ApiClientError } from '@/lib/api-client'
import { formatUSD, parseUSD, type Totals } from '@/lib/money'
import { formatQty } from '@/lib/recipes'
import { cn } from '@/lib/utils'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import type { SaleResult } from './types'

type Method = 'efectivo' | 'tarjeta' | 'transferencia'
type Order = { checkoutId: string; cart: { productId: string; quantity: number }[]; discount: import('./types').DiscountState }

const METHODS: { id: Method; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'efectivo', label: 'Efectivo', icon: Banknote },
  { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
  { id: 'transferencia', label: 'Transferencia', icon: Landmark },
]

export function ChargeDialog({
  open,
  onClose,
  totals,
  order,
  onPaid,
  onStockError,
}: {
  open: boolean
  onClose: () => void
  totals: Totals
  order: Order
  onPaid: (r: SaleResult) => void
  onStockError: () => void
}) {
  const [method, setMethod] = useState<Method>('efectivo')
  const [cash, setCash] = useState('')
  const [card, setCard] = useState<'4242' | '0002'>('4242')
  const [reference, setReference] = useState('')
  const [showCustomer, setShowCustomer] = useState(false)
  const [customer, setCustomer] = useState({ name: '', idNumber: '', email: '', address: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; lines?: string[] } | null>(null)
  const cashRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(null)
      const timer = setTimeout(() => {
        if (!document.activeElement?.matches('[role="radio"]')) cashRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [open, method])

  const cashCents = parseUSD(cash || '0')
  const change = cashCents !== null ? cashCents - totals.totalCents : null
  const quick = [500, 1000, 2000].filter((b) => b >= totals.totalCents || b === 2000)

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (busy) return
    setError(null)
    const payment =
      method === 'efectivo'
        ? { method, cashReceivedCents: cashCents ?? -1 }
        : method === 'tarjeta'
          ? { method, testCard: card }
          : { method, reference: reference.trim() }
    if (method === 'efectivo' && (cashCents === null || cashCents < 0)) return setError({ message: 'Escribe el monto recibido, por ejemplo 20 o 12,50.' })
    const d = order.discount
    const body = {
      checkoutId: order.checkoutId,
      items: order.cart,
      ...(d.kind === 'promo' ? { promotionId: d.promotionId } : {}),
      ...(d.kind === 'percent' || d.kind === 'amount' ? { discount: { type: d.kind, value: d.value, reason: d.reason } } : {}),
      ...(showCustomer && (customer.name || customer.idNumber) ? { customer } : {}),
      payment,
    }
    setBusy(true)
    try {
      const r = await api<SaleResult>('/api/checkout', { method: 'POST', json: body })
      onPaid(r)
    } catch (err) {
      const e = err as ApiClientError
      if (e.code === 'SIN_STOCK') {
        const f = (e.details as { faltantes?: { name: string; unit: string; needed: number; available: number }[] })?.faltantes ?? []
        setError({ message: 'No hay stock suficiente. Reduce la cantidad o pide una reposición.', lines: f.map((x) => `${x.name} · faltante de ${formatQty(x.needed - x.available, x.unit)}`) })
        onStockError()
      } else if (e.code === 'PAGO_RECHAZADO') {
        setError({ message: `${e.message}. ${method === 'efectivo' ? 'Corrige el monto recibido o cambia de método.' : 'Prueba otra tarjeta o cambia de método.'}` })
      } else if (e.code === 'PRODUCTO_INACTIVO' || e.code === 'CONFLICTO') {
        setError({ message: e.code === 'PRODUCTO_INACTIVO' ? `${e.message}. Cierra el cobro y revisa el pedido.` : e.message })
        onStockError()
      } else if (e.code === 'RED') {
        setError({ message: 'Se perdió la conexión. Revisa las facturas antes de cambiar el pedido o volver a cobrar.' })
      } else {
        setError({ message: e.message })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={() => !busy && onClose()} title={`Cobrar ${formatUSD(totals.totalCents)}`} description="Elige el método de pago. Todos los pagos son simulados.">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Método de pago">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={method === m.id}
              tabIndex={method === m.id ? 0 : -1}
              onKeyDown={(e) => {
                const step = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0
                if (!step) return
                e.preventDefault()
                const next = (METHODS.indexOf(m) + step + METHODS.length) % METHODS.length
                setMethod(METHODS[next].id)
                e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
              }}
              onClick={() => setMethod(m.id)}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-semibold transition-colors sm:text-sm',
                method === m.id ? 'border-cacao bg-cacao text-white' : 'border-cacao/15 hover:border-cacao/40',
              )}
            >
              <m.icon className="size-5" />
              {m.label}
            </button>
          ))}
        </div>

        {method === 'efectivo' && (
          <div className="flex flex-col gap-3">
            <Field label="Monto recibido">
              {(id) => (
                <Input
                  id={id}
                  ref={cashRef}
                  inputMode="decimal"
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  placeholder={formatUSD(totals.totalCents)}
                  className="min-h-14 text-2xl font-bold tabular"
                  autoComplete="off"
                />
              )}
            </Field>
            <div className="grid grid-cols-4 gap-2">
              <button type="button" onClick={() => setCash((totals.totalCents / 100).toFixed(2))} className="min-h-12 rounded-xl border border-cacao/15 font-semibold hover:bg-vainilla-50">
                Exacto
              </button>
              {[500, 1000, 2000].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setCash(String(b / 100))}
                  disabled={!quick.includes(b) && b < totals.totalCents}
                  className="min-h-12 rounded-xl border border-cacao/15 font-semibold tabular hover:bg-vainilla-50 disabled:opacity-40"
                >
                  ${b / 100}
                </button>
              ))}
            </div>
            <div className={cn('flex items-baseline justify-between rounded-2xl px-4 py-3', change !== null && change >= 0 ? 'bg-mango' : 'bg-vainilla-50')}>
              <span className="font-semibold">Vuelto</span>
              <span className="text-2xl font-bold tabular">{change !== null && change >= 0 && cash ? formatUSD(change) : '—'}</span>
            </div>
            {change !== null && change < 0 && cash && <p className="text-sm text-fresa">Falta {formatUSD(-change)} para completar el total.</p>}
          </div>
        )}

        {method === 'tarjeta' && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Tarjeta de prueba</legend>
            {(
              [
                ['4242', 'Visa de prueba •••• 4242', 'Siempre se aprueba'],
                ['0002', 'Visa de prueba •••• 0002', 'Siempre se rechaza'],
              ] as const
            ).map(([v, label, hint]) => (
              <label
                key={v}
                className={cn(
                  'flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-4',
                  card === v ? 'border-fresa bg-fresa/5 ring-2 ring-fresa/20' : 'border-cacao/15 hover:border-cacao/40',
                )}
              >
                <input type="radio" name="card" value={v} checked={card === v} onChange={() => setCard(v)} className="size-4 accent-[#BB1F34]" />
                <span className="flex-1 font-semibold tabular">{label}</span>
                <span className="text-sm text-canela">{hint}</span>
              </label>
            ))}
            <p className="text-xs text-canela">No se pide ni se guarda ningún número de tarjeta real.</p>
          </fieldset>
        )}

        {method === 'transferencia' && (
          <Field label="Referencia de la transferencia" hint="De 6 a 20 letras o números, como aparece en el comprobante del cliente.">
            {(id, desc) => (
              <Input id={id} aria-describedby={desc} value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="Ej. TRX123456" autoComplete="off" maxLength={20} />
            )}
          </Field>
        )}

        <div className="rounded-2xl border border-cacao/10">
          <button
            type="button"
            onClick={() => setShowCustomer((s) => !s)}
            aria-expanded={showCustomer}
            className="flex min-h-12 w-full items-center justify-between px-4 text-left text-sm font-semibold"
          >
            <span>{showCustomer ? 'Factura con datos del cliente' : 'Consumidor final'}</span>
            <span className="flex items-center gap-1 text-canela">
              {showCustomer ? 'Quitar datos' : 'Agregar datos'} <ChevronDown className={cn('size-4 transition-transform', showCustomer && 'rotate-180')} />
            </span>
          </button>
          {showCustomer && (
            <div className="grid gap-3 border-t border-cacao/10 p-4 sm:grid-cols-2">
              <Field label="Nombre">{(id) => <Input id={id} value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />}</Field>
              <Field label="Cédula o RUC">
                {(id) => <Input id={id} inputMode="numeric" value={customer.idNumber} onChange={(e) => setCustomer({ ...customer, idNumber: e.target.value.replace(/\D/g, '') })} maxLength={13} />}
              </Field>
              <Field label="Correo (opcional)">{(id) => <Input id={id} type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />}</Field>
              <Field label="Dirección (opcional)">{(id) => <Input id={id} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />}</Field>
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="rounded-2xl bg-fresa/10 px-4 py-3 text-sm text-fresa">
            <p className="font-semibold">{error.message}</p>
            {error.lines && error.lines.length > 0 && (
              <ul className="mt-1 list-disc pl-5">
                {error.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            )}
            <p className="mt-1 text-cacao/80">El pedido sigue en el ticket.</p>
          </div>
        )}

        <Button type="submit" size="lg" loading={busy} className="text-lg">
          {busy ? 'Procesando pago…' : `Confirmar pago de ${formatUSD(totals.totalCents)}`}
        </Button>
      </form>
    </Dialog>
  )
}
