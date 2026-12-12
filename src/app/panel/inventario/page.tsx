import Link from 'next/link'
import { requirePageRole } from '@/server/auth/require-role'
import { listMovements, listSupplies } from '@/server/services/inventory'
import { formatQty } from '@/lib/recipes'
import { formatEcuador } from '@/lib/dates'
import { formatInvoiceNumber } from '@/lib/invoice-number'
import { cn } from '@/lib/utils'
import { Badge, EmptyState, PageHeader, Table, Td, Th } from '@/components/ui/misc'
import { Input } from '@/components/ui/field'
import { MovementButton, SupplyFormButton } from '@/components/panel/inventory/supply-actions'

export const metadata = { title: 'Inventario' }
export const dynamic = 'force-dynamic'

const TYPE_LABEL: Record<string, string> = { ingreso: 'Ingreso', venta: 'Venta', anulacion: 'Anulación', ajuste: 'Ajuste' }

export default async function InventarioPage({ searchParams }: { searchParams: Promise<{ q?: string; bajo?: string; vista?: string; insumo?: string; tipo?: string }> }) {
  const actor = await requirePageRole(['admin', 'cajero'])
  const isAdmin = actor.role === 'admin'
  const sp = await searchParams
  const historial = sp.vista === 'historial'

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Inventario"
        description={isAdmin ? 'Cada venta descuenta insumos según la receta. Registra aquí los ingresos y los ajustes.' : 'Consulta el stock de insumos. Solo un administrador puede modificarlo.'}
        actions={isAdmin && !historial ? <SupplyFormButton /> : undefined}
      />
      <nav aria-label="Vistas de inventario" className="mb-4 flex gap-1 border-b border-cacao/10">
        <Tab href="/panel/inventario" active={!historial}>
          Insumos
        </Tab>
        <Tab href="/panel/inventario?vista=historial" active={historial}>
          Movimientos
        </Tab>
      </nav>
      {historial ? <History supplyId={sp.insumo} type={sp.tipo} /> : <Supplies q={sp.q} low={sp.bajo === '1'} isAdmin={isAdmin} />}
    </div>
  )
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn('-mb-px min-h-11 border-b-2 px-4 py-2.5 text-sm font-semibold', active ? 'border-fresa text-cacao' : 'border-transparent text-canela hover:text-cacao')}
    >
      {children}
    </Link>
  )
}

async function Supplies({ q, low, isAdmin }: { q?: string; low: boolean; isAdmin: boolean }) {
  const supplies = await listSupplies({ q: q?.trim() || undefined, low })
  const lowCount = supplies.filter((s) => s.active && s.stock <= s.min_stock).length
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form role="search" className="w-full sm:w-72">
          {low && <input type="hidden" name="bajo" value="1" />}
          <label htmlFor="q" className="sr-only">
            Buscar insumo
          </label>
          <Input id="q" name="q" defaultValue={q} placeholder="Buscar insumo" />
        </form>
        <Link
          href={low ? '/panel/inventario' : '/panel/inventario?bajo=1'}
          className={cn('inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold', low ? 'border-cacao bg-cacao text-white' : 'border-cacao/15 bg-white text-canela hover:text-cacao')}
          aria-pressed={low}
        >
          {low ? 'Mostrando solo bajo mínimo' : 'Solo bajo mínimo'}
        </Link>
        {!low && lowCount > 0 && <p className="text-sm text-canela">{lowCount} bajo el mínimo</p>}
      </div>
      {supplies.length === 0 ? (
        <EmptyState
          title={q ? 'No encontramos insumos con ese nombre' : low ? 'Todos los insumos superan el mínimo' : 'Aún no hay insumos'}
          body={q ? 'Prueba con otra palabra o quita los filtros.' : low ? 'No hay reposiciones pendientes.' : isAdmin ? 'Pulsa «Nuevo insumo» para registrar el primero.' : 'Pide a administración que registre los insumos.'}
          action={(low || q) && <Link className="inline-flex min-h-11 items-center font-semibold underline" href="/panel/inventario">Ver todos los insumos</Link>}
        />
      ) : (
        <Table className="max-lg:[&_thead]:sr-only max-lg:[&_tr]:grid max-lg:[&_tr]:grid-cols-[minmax(0,1fr)_auto] max-lg:[&_tr]:items-center max-lg:[&_tr]:border-b max-lg:[&_tr]:p-3 max-lg:[&_td]:border-0 max-lg:[&_td]:px-1 max-lg:[&_td]:py-1">
          <caption className="sr-only">Insumos</caption>
          <thead>
            <tr>
              <Th>Insumo</Th>
              <Th className="text-right">Stock</Th>
              <Th className="hidden xl:table-cell">Nivel</Th>
              <Th className="hidden xl:table-cell">Recetas</Th>
              <Th>Estado</Th>
              {isAdmin && <Th className="text-right">Acciones</Th>}
            </tr>
          </thead>
          <tbody>
            {supplies.map((s) => {
              const isLow = s.active === 1 && s.stock <= s.min_stock
              const pct = s.min_stock > 0 ? Math.min(100, (s.stock / (s.min_stock * 3)) * 100) : 100
              return (
                <tr key={s.id} className={cn(!s.active && 'text-canela')}>
                  <Td>
                    <Link href={`/panel/inventario?vista=historial&insumo=${s.id}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">
                      {s.name}
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular">
                    <span className={cn('font-semibold', s.stock <= 0 && 'text-fresa')}>{formatQty(s.stock, s.unit)}</span>
                    <span className="block text-xs text-canela">mín. {formatQty(s.min_stock, s.unit)}</span>
                  </Td>
                  <Td className="hidden w-40 xl:table-cell">
                    <div className="h-2 rounded-full bg-vainilla-50" aria-hidden>
                      <div className={cn('h-2 rounded-full', s.stock <= 0 ? 'bg-fresa' : isLow ? 'bg-mango' : 'bg-canela/60')} style={{ width: `${Math.max(3, pct)}%` }} />
                    </div>
                  </Td>
                  <Td className="hidden xl:table-cell">{s.used_in} {s.used_in === 1 ? 'producto' : 'productos'}</Td>
                  <Td>{!s.active ? <Badge>Inactivo</Badge> : s.stock <= 0 ? <Badge tone="bad">Agotado</Badge> : isLow ? <Badge tone="warn">Bajo mínimo</Badge> : <Badge tone="ok">OK</Badge>}</Td>
                  {isAdmin && (
                    <Td className="whitespace-nowrap text-right max-lg:col-span-2">
                      <div className="flex justify-end gap-1 max-lg:justify-between">
                        <MovementButton supply={s} type="ingreso" />
                        <MovementButton supply={s} type="ajuste" />
                        <SupplyFormButton supply={s} />
                      </div>
                    </Td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </Table>
      )}
    </>
  )
}

async function History({ supplyId, type }: { supplyId?: string; type?: string }) {
  const [rows, supplies] = await Promise.all([listMovements({ supplyId, type: type && TYPE_LABEL[type] ? type : undefined, limit: 150 }), listSupplies()])
  return (
    <>
      <form className="mb-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="vista" value="historial" />
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Insumo
          <select name="insumo" defaultValue={supplyId ?? ''} className="min-h-11 rounded-xl border border-cacao/20 bg-white px-3">
            <option value="">Todos</option>
            {supplies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Tipo
          <select name="tipo" defaultValue={type ?? ''} className="min-h-11 rounded-xl border border-cacao/20 bg-white px-3">
            <option value="">Todos</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button className="min-h-11 rounded-full bg-vainilla-100 px-5 text-sm font-semibold hover:bg-vainilla">Filtrar</button>
      </form>
      {rows.length === 0 ? (
        <EmptyState
          title={supplyId || type ? 'No hay movimientos con esos filtros' : 'Todavía no hay movimientos'}
          body="Aquí aparecerán los ingresos, las ventas, los ajustes y las anulaciones."
          action={(supplyId || type) && <Link className="inline-flex min-h-11 items-center font-semibold underline" href="/panel/inventario?vista=historial">Ver todos los movimientos</Link>}
        />
      ) : (
        <Table className="max-lg:[&_thead]:sr-only max-lg:[&_tr]:grid max-lg:[&_tr]:grid-cols-[minmax(0,1fr)_auto] max-lg:[&_tr]:items-center max-lg:[&_tr]:border-b max-lg:[&_tr]:p-3 max-lg:[&_td]:border-0 max-lg:[&_td]:px-1 max-lg:[&_td]:py-1">
          <caption className="sr-only">Movimientos de inventario</caption>
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th>Insumo</Th>
              <Th>Tipo</Th>
              <Th className="text-right">Cantidad</Th>
              <Th className="hidden text-right md:table-cell">Queda</Th>
              <Th className="hidden lg:table-cell">Detalle</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <Td className="whitespace-nowrap text-canela tabular max-lg:text-right max-lg:text-xs">{formatEcuador(m.created_at)}</Td>
                <Td className="max-lg:col-start-1 max-lg:row-start-1 max-lg:font-semibold">{m.supply_name}</Td>
                <Td>
                  <Badge tone={m.type === 'venta' ? 'neutral' : m.type === 'anulacion' ? 'info' : m.type === 'ingreso' ? 'ok' : 'warn'}>{TYPE_LABEL[m.type] ?? m.type}</Badge>
                </Td>
                <Td className={cn('whitespace-nowrap text-right font-semibold tabular', m.quantity < 0 ? 'text-fresa' : 'text-[#1d5c33]')}>
                  {m.quantity > 0 ? '+' : '−'}
                  {formatQty(Math.abs(m.quantity), m.unit)}
                </Td>
                <Td className="whitespace-nowrap tabular lg:text-right"><span className="lg:hidden">Queda </span>{formatQty(m.stock_after, m.unit)}</Td>
                <Td className="text-sm max-lg:col-span-2 [overflow-wrap:anywhere]">
                  {m.invoice_id ? (
                    <Link href={`/panel/facturas/${m.invoice_id}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">
                      Factura {formatInvoiceNumber(m.invoice_number!)}
                    </Link>
                  ) : (
                    m.note
                  )}
                  <span className="block text-xs text-canela">{m.user_name}</span>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}
