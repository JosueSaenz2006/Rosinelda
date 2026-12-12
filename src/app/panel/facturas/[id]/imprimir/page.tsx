import { notFound } from 'next/navigation'
import { requirePageRole } from '@/server/auth/require-role'
import { getInvoiceDetail } from '@/server/services/invoices'
import { getSettings } from '@/server/services/settings'
import { formatInvoiceNumber } from '@/lib/invoice-number'
import { formatEcuador } from '@/lib/dates'
import { formatUSD } from '@/lib/money'
import { PAYMENT_LABEL } from '@/lib/utils'
import { PrintActions } from './print-actions'

export const metadata = { title: 'Imprimir factura' }

// Comprobante de 80 mm pensado para impresora térmica; también se ve bien en A4.
export default async function ImprimirPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole(['admin', 'cajero'])
  const { id } = await params
  const [inv, s] = await Promise.all([getInvoiceDetail(id), getSettings()])
  if (!inv) notFound()
  const num = formatInvoiceNumber(inv.number)
  return (
    <div className="min-h-dvh bg-vainilla-50 py-6 print:min-h-0 print:bg-white print:py-0">
      <style>{`@page { size: 80mm 240mm; margin: 4mm; } @media print { body { min-height: 0 !important; } tr, dl { break-inside: avoid; } }`}</style>
      <PrintActions />
      <article className="mx-auto w-[80mm] bg-white p-4 font-sans text-[11px] leading-snug text-black shadow-sm [overflow-wrap:anywhere] print:w-full print:max-w-[72mm] print:p-0 print:shadow-none">
        <header className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/rosinelda-logo.svg" alt="La Rosinelda" className="mx-auto h-16 w-auto" />
          <p className="mt-1 font-semibold">{s.business_name}</p>
          <p>{s.address}</p>
          <p>Tel. {s.phone}</p>
        </header>
        <hr className="my-2 border-dashed border-black/40" />
        <p className="text-center text-[13px] font-bold">FACTURA {num}</p>
        {inv.status === 'anulada' && <p className="mt-1 text-center text-[13px] font-bold">*** ANULADA ***</p>}
        <p className="text-center">{formatEcuador(inv.issued_at)} · Atendió {inv.cashier}</p>
        <hr className="my-2 border-dashed border-black/40" />
        <p>
          <span className="font-semibold">Cliente:</span> {inv.customer_name}
        </p>
        <p>
          <span className="font-semibold">C.I./RUC:</span> {inv.customer_id_number}
        </p>
        {inv.customer_address && <p>{inv.customer_address}</p>}
        <hr className="my-2 border-dashed border-black/40" />
        <table className="w-full tabular">
          <thead>
            <tr className="text-left">
              <th className="font-semibold">Cant.</th>
              <th className="font-semibold">Producto</th>
              <th className="text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((it, i) => (
              <tr key={i} className="align-top">
                <td className="pr-1">{it.quantity}</td>
                <td>
                  {it.product_name}
                  <span className="block text-black/60">{formatUSD(it.unit_price_cents)} c/u</span>
                </td>
                <td className="text-right">{formatUSD(it.line_total_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="my-2 border-dashed border-black/40" />
        <dl className="space-y-0.5 tabular">
          <Row k="Subtotal" v={formatUSD(inv.subtotal_cents)} />
          {inv.discount_cents > 0 && <Row k="Descuento" v={`− ${formatUSD(inv.discount_cents)}`} />}
          <Row k={`IVA ${inv.iva_rate_bp / 100} %`} v={formatUSD(inv.iva_cents)} />
          <div className="flex justify-between pt-1 text-[14px] font-bold">
            <dt>TOTAL</dt>
            <dd>{formatUSD(inv.total_cents)}</dd>
          </div>
        </dl>
        <hr className="my-2 border-dashed border-black/40" />
        <p>
          <span className="font-semibold">Pago:</span> {PAYMENT_LABEL[inv.payment_method] ?? inv.payment_method}
          {inv.payment?.card_last4 && ` •••• ${inv.payment.card_last4}`}
          {inv.payment?.transfer_reference && ` · ref. ${inv.payment.transfer_reference}`}
        </p>
        {inv.payment?.cash_received_cents != null && (
          <p className="tabular">
            Recibido {formatUSD(inv.payment.cash_received_cents)} · Vuelto {formatUSD(inv.payment.change_cents ?? 0)}
          </p>
        )}
        <hr className="my-2 border-dashed border-black/40" />
        <p className="text-center font-semibold">¡Gracias por tu visita!</p>
        <p className="text-center">{s.tagline}</p>
        <p className="mt-2 text-center text-[9px] text-black/60">
          Documento de demostración sin validez tributaria. No reemplaza a un comprobante electrónico autorizado por el SRI.
        </p>
      </article>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  )
}
