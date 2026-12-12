import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { requirePageRole } from '@/server/auth/require-role'
import { getDashboard, type RangeKey } from '@/server/services/dashboard'
import { formatUSD } from '@/lib/money'
import { formatEcuadorTime, formatEcuadorDate } from '@/lib/dates'
import { formatQty } from '@/lib/recipes'
import { formatInvoiceNumber } from '@/lib/invoice-number'
import { PAYMENT_LABEL, cn } from '@/lib/utils'
import { Badge, Card, EmptyState } from '@/components/ui/misc'
import { buttonClass } from '@/components/ui/button'
import { SalesChart } from '@/components/panel/sales-chart'

export const metadata = { title: 'Panel' }
export const dynamic = 'force-dynamic'

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'hoy', label: 'Hoy' },
  { key: '7d', label: '7 días' },
  { key: '30d', label: '30 días' },
]

export default async function PanelPage({ searchParams }: { searchParams: Promise<{ rango?: string }> }) {
  const actor = await requirePageRole(['admin', 'cajero'])
  if (actor.role === 'cajero') redirect('/panel/pos')
  const { rango } = await searchParams
  const range: RangeKey = rango === '7d' || rango === '30d' ? rango : 'hoy'
  const d = await getDashboard(range)
  const prev = d.previousTotalCents
  const delta = prev > 0 ? Math.round(((d.cards.totalCents - prev) / prev) * 100) : null
  const rangeWord = range === 'hoy' ? 'ayer' : range === '7d' ? 'los 7 días anteriores' : 'los 30 días anteriores'
  const maxMethod = Math.max(1, ...d.byMethod.map((m) => m.cents))

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-[28px]">Hola, {actor.name.split(' ')[0]}</h1>
          <p className="mt-1 text-canela">Así van las ventas de La Rosinelda.</p>
        </div>
        <nav aria-label="Rango de fechas" className="inline-flex rounded-full border border-cacao/15 bg-white p-1">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={r.key === 'hoy' ? '/panel' : `/panel?rango=${r.key}`}
              aria-current={r.key === range ? 'page' : undefined}
              className={cn(
                'min-h-11 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                r.key === range ? 'bg-cacao text-white' : 'text-canela hover:text-cacao',
              )}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-canela">Total vendido</p>
          <p className="mt-1 text-3xl font-bold tabular">{formatUSD(d.cards.totalCents)}</p>
          <p className="mt-1 text-xs text-canela">
            {delta === null ? 'Sin ventas para comparar' : `${delta >= 0 ? '+' : ''}${delta} % frente a ${rangeWord}`}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-canela">Ventas</p>
          <p className="mt-1 text-3xl font-bold tabular">{d.cards.salesCount}</p>
          <p className="mt-1 text-xs text-canela">Ticket promedio {formatUSD(d.cards.avgTicketCents)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-canela">IVA cobrado</p>
          <p className="mt-1 text-3xl font-bold tabular">{formatUSD(d.cards.ivaCents)}</p>
          <p className="mt-1 text-xs text-canela">Descuentos {formatUSD(d.cards.discountCents)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-canela">Incidencias</p>
          <p className="mt-1 text-3xl font-bold tabular">{d.cards.voidedCount + d.cards.rejectedCount}</p>
          <p className="mt-1 text-xs text-canela">
            {d.cards.voidedCount} anuladas · {d.cards.rejectedCount} pagos rechazados
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="p-5">
          <h2 className="font-bold">{range === 'hoy' ? 'Ventas por hora' : 'Ventas por día'}</h2>
          <SalesChart data={d.series} />
        </Card>
        <Card className="overflow-hidden">
          {d.heladoDelDia ? (
            <div className="relative h-full min-h-52 bg-fresa p-5 text-white">
              <p className="text-sm font-semibold text-white/80">Sabor más pedido hoy</p>
              <p className="mt-2 text-3xl font-bold leading-tight">{d.heladoDelDia.product_name}</p>
              <p className="mt-1 text-white/85">{d.heladoDelDia.qty} servidos</p>
              {d.heladoDelDia.image_url && <Image src={d.heladoDelDia.image_url} alt="" width={112} height={112} className="ml-auto mt-2 size-24 rotate-12 rounded-full object-cover" />}
            </div>
          ) : (
            <div className="flex h-full min-h-52 flex-col justify-center bg-vainilla-50 p-5">
              <p className="text-sm font-semibold text-canela">Sabor más pedido hoy</p>
              <p className="mt-2 text-lg font-bold">Todavía no se vende un sabor hoy.</p>
              <Link href="/panel/pos" className={buttonClass('primary', 'md', 'mt-4 self-start')}>
                Abrir la caja
              </Link>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-3 font-bold">Más vendidos</h2>
          {d.top.length === 0 ? (
            <p className="text-sm text-canela">Sin ventas en este rango.</p>
          ) : (
            <ol className="space-y-2.5">
              {d.top.map((t, i) => (
                <li key={t.product_id} className="flex items-center gap-3 text-sm">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-vainilla-100 text-xs font-bold">{i + 1}</span>
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{t.product_name}</span>
                  <span className="tabular text-canela">{t.qty} u.</span>
                  <span className="text-right font-semibold tabular">{formatUSD(t.cents)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold">Formas de pago</h2>
          {d.byMethod.length === 0 ? (
            <p className="text-sm text-canela">Sin ventas en este rango.</p>
          ) : (
            <ul className="space-y-3">
              {d.byMethod.map((m) => (
                <li key={m.method} className="text-sm">
                  <div className="flex justify-between">
                    <span>
                      {PAYMENT_LABEL[m.method] ?? m.method} <span className="text-canela">· {m.count}</span>
                    </span>
                    <span className="font-semibold tabular">{formatUSD(m.cents)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-vainilla-50">
                    <div className="h-2 rounded-full bg-canela" style={{ width: `${(m.cents / maxMethod) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5 md:col-span-2 xl:col-span-1">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Insumos por reponer</h2>
            <Link href="/panel/inventario?bajo=1" className="text-sm font-semibold text-canela hover:text-cacao">
              Ver todos
            </Link>
          </div>
          {d.lowStock.length === 0 ? (
            <p className="text-sm text-canela">Todo el inventario está sobre el mínimo.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.lowStock.map((s) => (
                <li key={s.id} className="flex justify-between gap-2">
                  <span>{s.name}</span>
                  <span className={cn('tabular', s.stock <= 0 ? 'font-semibold text-fresa' : 'text-canela')}>
                    {formatQty(s.stock, s.unit)} / mín. {formatQty(s.min_stock, s.unit)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Últimas facturas</h2>
          <Link href="/panel/facturas" className="text-sm font-semibold text-canela hover:text-cacao">
            Ver facturas
          </Link>
        </div>
        {d.lastInvoices.length === 0 ? (
          <EmptyState title="Aún no hay facturas" body="Las ventas de la caja aparecen aquí." />
        ) : (
          <ul className="divide-y divide-cacao/5 text-sm">
            {d.lastInvoices.map((f) => (
              <li key={f.id}>
                <Link href={`/panel/facturas/${f.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 hover:bg-vainilla-50/40">
                  <span className="w-36 font-semibold tabular">{formatInvoiceNumber(f.number)}</span>
                  <span className="flex-1">{f.customer_name}</span>
                  <span className="text-canela tabular">
                    {formatEcuadorDate(f.issued_at)} {formatEcuadorTime(f.issued_at)}
                  </span>
                  <span className="text-canela">{PAYMENT_LABEL[f.payment_method] ?? f.payment_method}</span>
                  {f.status === 'anulada' && <Badge tone="bad">Anulada</Badge>}
                  <span className="w-20 text-right font-semibold tabular">{formatUSD(f.total_cents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
