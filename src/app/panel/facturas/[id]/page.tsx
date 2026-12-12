import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Printer } from 'lucide-react'
import { requirePageRole } from '@/server/auth/require-role'
import { getInvoiceDetail } from '@/server/services/invoices'
import { getSettings } from '@/server/services/settings'
import { formatInvoiceNumber } from '@/lib/invoice-number'
import { formatEcuador } from '@/lib/dates'
import { formatUSD } from '@/lib/money'
import { formatQty } from '@/lib/recipes'
import { PAYMENT_LABEL } from '@/lib/utils'
import { Badge, Card } from '@/components/ui/misc'
import { buttonClass } from '@/components/ui/button'
import { VoidInvoice } from './void-invoice'

export const metadata = { title: 'Factura' }

export default async function FacturaPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePageRole(['admin', 'cajero'])
  const { id } = await params
  const [inv, settings] = await Promise.all([getInvoiceDetail(id), getSettings()])
  if (!inv) notFound()
  const voided = inv.status === 'anulada'
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/panel/facturas" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-canela hover:text-cacao">
        <ArrowLeft className="size-4" aria-hidden /> Facturas
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tabular md:text-[28px]">Factura {formatInvoiceNumber(inv.number)}</h1>
        {voided ? <Badge tone="bad">Anulada</Badge> : <Badge tone="ok">Emitida</Badge>}
        <div className="ml-auto flex gap-2">
          <Link href={`/panel/facturas/${inv.id}/imprimir`} target="_blank" className={buttonClass('outline')}>
            <Printer className="size-4" aria-hidden /> Imprimir
          </Link>
          {actor.role === 'admin' && !voided && <VoidInvoice invoiceId={inv.id} display={formatInvoiceNumber(inv.number)} />}
        </div>
      </div>

      {voided && (
        <div className="mb-6 rounded-2xl border border-fresa/30 bg-fresa/5 p-4 text-sm" role="status">
          <p className="font-semibold text-fresa">Anulada por {inv.voided_by_name} el {formatEcuador(inv.voided_at!)}</p>
          <p className="mt-1">Motivo: {inv.void_reason}</p>
          <p className="mt-1 text-canela">El inventario consumido se devolvió con movimientos de anulación. El número no se reutiliza.</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <div className="grid gap-4 border-b border-cacao/10 pb-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-canela">Cliente</p>
              <p className="font-semibold">{inv.customer_name}</p>
              <p className="tabular">{inv.customer_id_number}</p>
              {inv.customer_email && <p>{inv.customer_email}</p>}
              {inv.customer_address && <p>{inv.customer_address}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-canela">Emitida</p>
              <p className="font-semibold tabular">{formatEcuador(inv.issued_at)}</p>
              <p>Atendió {inv.cashier}</p>
              <p className="text-canela">{settings.business_name}</p>
            </div>
          </div>
          <table className="mt-4 w-full text-sm">
            <caption className="sr-only">Detalle de productos</caption>
            <thead className="text-left text-canela">
              <tr>
                <th className="pb-2 font-semibold">Producto</th>
                <th className="pb-2 text-right font-semibold">Cant.</th>
                <th className="pb-2 text-right font-semibold">P. unit.</th>
                <th className="pb-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {inv.items.map((it, i) => (
                <tr key={i} className="border-t border-cacao/5">
                  <td className="py-2">{it.product_name}</td>
                  <td className="py-2 text-right">{it.quantity}</td>
                  <td className="py-2 text-right">{formatUSD(it.unit_price_cents)}</td>
                  <td className="py-2 text-right">{formatUSD(it.line_total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="ml-auto mt-4 max-w-xs space-y-1 border-t border-cacao/10 pt-4 text-sm tabular">
            <div className="flex justify-between"><dt className="text-canela">Subtotal</dt><dd>{formatUSD(inv.subtotal_cents)}</dd></div>
            {inv.discount_cents > 0 && (
              <div className="flex justify-between"><dt className="text-canela">Descuento{inv.discount_reason ? ` (${inv.discount_reason})` : ''}</dt><dd>− {formatUSD(inv.discount_cents)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-canela">Base imponible</dt><dd>{formatUSD(inv.subtotal_cents - inv.discount_cents)}</dd></div>
            <div className="flex justify-between"><dt className="text-canela">IVA {inv.iva_rate_bp / 100} %</dt><dd>{formatUSD(inv.iva_cents)}</dd></div>
            <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatUSD(inv.total_cents)}</dd></div>
          </dl>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="p-5 text-sm">
            <h2 className="mb-2 font-bold">Pago</h2>
            <p>{PAYMENT_LABEL[inv.payment_method] ?? inv.payment_method}</p>
            {inv.payment?.cash_received_cents != null && (
              <p className="text-canela tabular">
                Recibido {formatUSD(inv.payment.cash_received_cents)} · vuelto {formatUSD(inv.payment.change_cents ?? 0)}
              </p>
            )}
            {inv.payment?.card_last4 && <p className="text-canela tabular">Tarjeta de prueba •••• {inv.payment.card_last4}</p>}
            {inv.payment?.transfer_reference && <p className="text-canela tabular">Referencia {inv.payment.transfer_reference}</p>}
          </Card>
          <Card className="p-5 text-sm">
            <h2 className="mb-2 font-bold">Movimientos de inventario</h2>
            {inv.movements.length === 0 ? (
              <p className="text-canela">Esta factura no tiene movimientos de inventario registrados.</p>
            ) : (
              <ul className="space-y-1.5">
                {inv.movements.map((m, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span>
                      {m.supply_name}
                      {m.type === 'anulacion' && <span className="ml-1 text-xs text-canela">(devuelto)</span>}
                    </span>
                    <span className={`tabular ${m.quantity < 0 ? 'text-fresa' : 'text-[#2f8a4c]'}`}>
                      {m.quantity > 0 ? '+' : '−'}
                      {formatQty(Math.abs(m.quantity), m.unit)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
