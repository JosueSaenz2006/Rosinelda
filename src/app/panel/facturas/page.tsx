import Link from 'next/link'
import { requirePageRole } from '@/server/auth/require-role'
import { listInvoices } from '@/server/services/invoices'
import { formatInvoiceNumber } from '@/lib/invoice-number'
import { formatEcuador, ecuadorDateStart } from '@/lib/dates'
import { formatUSD } from '@/lib/money'
import { PAYMENT_LABEL } from '@/lib/utils'
import { Badge, EmptyState, PageHeader, Table, Td, Th } from '@/components/ui/misc'
import { buttonClass } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/field'

export const metadata = { title: 'Facturas' }
const PAGE = 20

export default async function FacturasPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const actor = await requirePageRole(['admin', 'cajero'])
  const sp = await searchParams
  const filtered = Boolean(sp.q || sp.estado || sp.desde || sp.hasta || sp.pagina)
  const page = Math.max(1, Number(sp.pagina) || 1)
  const from = sp.desde && /^\d{4}-\d{2}-\d{2}$/.test(sp.desde) ? ecuadorDateStart(sp.desde) : undefined
  const to = sp.hasta && /^\d{4}-\d{2}-\d{2}$/.test(sp.hasta) ? ecuadorDateStart(sp.hasta) + 86_400_000 : undefined
  const { rows, hasMore } = await listInvoices({ q: sp.q?.trim() || undefined, status: sp.estado, from, to, limit: PAGE, offset: (page - 1) * PAGE })
  const qs = (p: number) => {
    const u = new URLSearchParams()
    for (const k of ['q', 'estado', 'desde', 'hasta'] as const) if (sp[k]) u.set(k, sp[k]!)
    u.set('pagina', String(p))
    return `?${u}`
  }
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Facturas" description={actor.role === 'admin' ? 'Busca por número, cliente o cédula. Abre una factura para verla, imprimirla o anularla.' : 'Busca por número, cliente o cédula para ver o imprimir una factura. Solo administración puede anularla.'} />
      <form className="mb-4 grid gap-3 rounded-2xl border border-cacao/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]" role="search">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Buscar
          <Input name="q" defaultValue={sp.q} placeholder="Número, cliente o cédula" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Estado
          <Select name="estado" defaultValue={sp.estado ?? ''}>
            <option value="">Todas</option>
            <option value="emitida">Emitidas</option>
            <option value="anulada">Anuladas</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Desde
          <Input type="date" name="desde" defaultValue={sp.desde} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Hasta
          <Input type="date" name="hasta" defaultValue={sp.hasta} />
        </label>
        <div className="flex items-end gap-2">
          <button className={buttonClass('secondary', 'md', 'flex-1')}>Filtrar</button>
          <Link href="/panel/facturas" className={buttonClass('ghost')}>
            Limpiar
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          title={filtered ? 'No hay facturas con esos filtros' : 'Aún no se han emitido facturas'}
          body={filtered ? 'Revisa el número o cambia el intervalo de fechas.' : 'La primera factura aparecerá aquí cuando se apruebe un pago en caja.'}
          action={
            <Link href={filtered ? '/panel/facturas' : '/panel/pos'} className={buttonClass('primary')}>
              {filtered ? 'Ver todas las facturas' : 'Ir a la caja'}
            </Link>
          }
        />
      ) : (
        <Table className="lg:max-xl:[&_td]:px-2 lg:max-xl:[&_th]:px-2 max-lg:[&_thead]:sr-only max-lg:[&_tr]:grid max-lg:[&_tr]:grid-cols-[1fr_auto] max-lg:[&_tr]:items-center max-lg:[&_tr]:border-b max-lg:[&_tr]:p-3 max-lg:[&_td]:border-0 max-lg:[&_td]:px-1 max-lg:[&_td]:py-1">
          <caption className="sr-only">Facturas emitidas</caption>
          <thead>
            <tr>
              <Th>Número</Th>
              <Th>Fecha</Th>
              <Th>Cliente</Th>
              <Th className="max-lg:text-xs max-lg:text-canela">Pago</Th>
              <Th className="max-lg:text-xs max-lg:text-canela">Cajero</Th>
              <Th className="text-right">Total</Th>
              <Th>Estado</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-vainilla-50/40">
                <Td>
                  <Link href={`/panel/facturas/${r.id}`} className="inline-flex min-h-11 items-center font-semibold tabular underline-offset-2 hover:underline">
                    {formatInvoiceNumber(r.number)}
                  </Link>
                </Td>
                <Td className="whitespace-nowrap text-canela tabular max-lg:text-right max-sm:text-xs">{formatEcuador(r.issued_at)}</Td>
                <Td className="max-lg:col-span-2 max-lg:row-start-2 [overflow-wrap:anywhere]">{r.customer_name}</Td>
                <Td className="max-lg:text-xs max-lg:text-canela">{PAYMENT_LABEL[r.payment_method] ?? r.payment_method}</Td>
                <Td className="max-lg:text-xs max-lg:text-canela">{r.cashier}</Td>
                <Td className={`text-right font-semibold tabular ${r.status === 'anulada' ? 'text-canela line-through' : ''}`}>{formatUSD(r.total_cents)}</Td>
                <Td className="max-lg:col-start-1 max-lg:row-start-4">{r.status === 'anulada' ? <Badge tone="bad">Anulada</Badge> : <Badge tone="ok">Emitida</Badge>}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {(page > 1 || hasMore) && (
        <nav className="mt-4 flex justify-between" aria-label="Paginación">
          {page > 1 ? (
            <Link href={qs(page - 1)} className={buttonClass('outline')}>
              Anteriores
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={qs(page + 1)} className={buttonClass('outline')}>
              Siguientes
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
