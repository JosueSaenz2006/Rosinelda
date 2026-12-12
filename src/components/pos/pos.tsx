'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CheckCircle2, IceCreamBowl, Minus, Plus, Printer, RotateCcw, Search, ShoppingBag, Tag, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api-client'
import { computeTotals, formatUSD, type DiscountInput } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button, buttonClass } from '@/components/ui/button'
import { openMobileDialog } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/misc'
import { ChargeDialog } from './charge-dialog'
import { DiscountDialog } from './discount-dialog'
import type { CartLine, DiscountState, PosCatalog, PosProduct, SaleResult } from './types'

const STORAGE_KEY = 'rs-pos-order'
type Stored = { checkoutId: string; cart: CartLine[]; discount: DiscountState }
type Flyer = { id: number; src: string | null; from: DOMRect; to: DOMRect }

function newOrder(): Stored {
  return { checkoutId: crypto.randomUUID(), cart: [], discount: { kind: 'none' } }
}

export function Pos({ cashierName }: { cashierName: string }) {
  const [catalog, setCatalog] = useState<PosCatalog | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [order, setOrder] = useState<Stored | null>(null)
  const [category, setCategory] = useState<string>('todas')
  const [query, setQuery] = useState('')
  const [charging, setCharging] = useState(false)
  const [discountOpen, setDiscountOpen] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [result, setResult] = useState<SaleResult | null>(null)
  const [flyers, setFlyers] = useState<Flyer[]>([])
  const [bump, setBump] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)
  const ticketTargetRef = useRef<HTMLDivElement>(null)
  const mobileTargetRef = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()

  // Pedido en curso: sobrevive a una recarga.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOrder(raw ? (JSON.parse(raw) as Stored) : newOrder())
    } catch {
      setOrder(newOrder())
    }
  }, [])
  useEffect(() => {
    if (order) localStorage.setItem(STORAGE_KEY, JSON.stringify(order))
  }, [order])

  const load = useCallback(async () => {
    try {
      const data = await api<PosCatalog>('/api/pos/catalog', { cache: 'no-store' })
      setCatalog(data)
      setLoadError(null)
    } catch (e) {
      setLoadError((e as Error).message)
    }
  }, [])

  // Precios y existencias frescas: al enfocar la pestaña y cada 30 s.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
    const t = setInterval(load, 30_000)
    const onFocus = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onFocus)
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onFocus)
      window.removeEventListener('focus', onFocus)
    }
  }, [load])

  const byId = useMemo(() => new Map(catalog?.products.map((p) => [p.id, p]) ?? []), [catalog])

  const lines = useMemo(
    () =>
      (order?.cart ?? [])
        .map((l) => ({ line: l, product: byId.get(l.productId) }))
        .filter((x): x is { line: CartLine; product: PosProduct } => Boolean(x.product)),
    [order, byId],
  )

  const promo = order?.discount.kind === 'promo' ? catalog?.promotions.find((p) => p.id === (order.discount as { promotionId: string }).promotionId) : undefined
  const discountInput: DiscountInput = !order
    ? null
    : order.discount.kind === 'promo'
      ? promo
        ? { type: 'promo', percent: promo.discountPercent, productId: promo.productId }
        : null
      : order.discount.kind === 'none'
        ? null
        : { type: order.discount.kind, value: order.discount.value }

  const totals = computeTotals({
    lines: lines.map(({ line, product }) => ({ productId: product.id, unitPriceCents: product.priceCents, quantity: line.quantity })),
    discount: discountInput,
    ivaRateBp: catalog?.ivaRateBp ?? 1500,
  })
  const itemCount = lines.reduce((a, l) => a + l.line.quantity, 0)
  const unavailable = catalog && order ? order.cart.filter((l) => !byId.has(l.productId)) : []

  const canCharge = lines.length > 0 && unavailable.length === 0
  const visible = useMemo(() => {
    if (!catalog) return []
    const q = query.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    return catalog.products.filter(
      (p) =>
        (category === 'todas' || p.categoryId === category) &&
        (!q || p.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)),
    )
  }, [catalog, category, query])

  function setCart(fn: (cart: CartLine[]) => CartLine[]) {
    setOrder((o) => (o ? { ...o, cart: fn(o.cart) } : o))
  }

  function add(p: PosProduct, el?: HTMLElement | null) {
    const inCart = order?.cart.find((l) => l.productId === p.id)?.quantity ?? 0
    if (inCart + 1 > p.servings) {
      toast.error(p.servings === 0 ? `${p.name} está agotado` : `Solo alcanza para ${p.servings} de ${p.name}`)
      return
    }
    setCart((cart) => {
      const i = cart.findIndex((l) => l.productId === p.id)
      if (i === -1) return [...cart, { productId: p.id, quantity: 1 }]
      return cart.map((l, j) => (j === i ? { ...l, quantity: Math.min(99, l.quantity + 1) } : l))
    })
    setBump((b) => b + 1)
    // "Scoop": una bolita con la foto salta al ticket (Vibe Pack). Sin animación si el sistema pide menos movimiento.
    const target = window.matchMedia('(min-width: 1024px)').matches ? ticketTargetRef.current : mobileTargetRef.current
    if (!reduce && el && target) {
      setFlyers((f) => [...f, { id: Date.now() + Math.random(), src: p.imageUrl, from: el.getBoundingClientRect(), to: target.getBoundingClientRect() }])
    }
  }

  function changeQty(productId: string, delta: number) {
    const p = byId.get(productId)
    setCart((cart) =>
      cart
        .map((l) => {
          if (l.productId !== productId) return l
          const q = l.quantity + delta
          if (p && delta > 0 && q > p.servings) {
            toast.error(`Solo alcanza para ${p.servings} de ${p.name}`)
            return l
          }
          return { ...l, quantity: Math.min(99, q) }
        })
        .filter((l) => l.quantity > 0),
    )
  }

  const resetOrder = useCallback(() => {
    setOrder(newOrder())
    setResult(null)
    setQuery('')
    setCategory('todas')
    setSheet(false)
    searchRef.current?.focus()
  }, [])

  // Atajos: "/" buscar, Enter cobrar, F2 nueva venta. Esc lo maneja cada diálogo.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || result || document.querySelector('dialog[open]')) return
      const t = e.target as HTMLElement
      const typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'
      if (e.key === '/' && !typing) {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'F2') {
        e.preventDefault()
        resetOrder()
      } else if (e.key === 'Enter' && !t.closest('button,a') && !charging && !discountOpen && canCharge && (!typing || t === searchRef.current)) {
        if (t === searchRef.current && visible.length === 1 && query) return
        e.preventDefault()
        setCharging(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [charging, discountOpen, result, canCharge, resetOrder, visible.length, query])

  function onSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && visible.length === 1 && query) {
      e.preventDefault()
      add(visible[0], e.currentTarget)
      setQuery('')
    }
    if (e.key === 'Escape') setQuery('')
  }

  function onPaid(r: SaleResult) {
    setCharging(false)
    setResult(r)
    localStorage.removeItem(STORAGE_KEY)
    load()
  }

  if (result) return <SaleSuccess result={result} onNew={resetOrder} />

  const ticket = (
    <Ticket
      lines={lines}
      totals={totals}
      discount={order?.discount ?? { kind: 'none' }}
      promoTitle={promo?.title}
      bump={bump}
      targetRef={ticketTargetRef}
      cashierName={cashierName}
      onQty={changeQty}
      onRemove={(id) => setCart((c) => c.filter((l) => l.productId !== id))}
      onClear={() => setOrder((o) => (o ? { ...o, cart: [], discount: { kind: 'none' } } : o))}
      onDiscount={() => setDiscountOpen(true)}
      onRemoveDiscount={() => setOrder((o) => (o ? { ...o, discount: { kind: 'none' } } : o))}
      canCharge={canCharge}
      onCharge={() => setCharging(true)}
    />
  )

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
      <section className="min-w-0 px-4 pb-32 pt-5 lg:px-6 lg:pb-8" aria-label="Productos">
        <div className="sticky top-[61px] z-20 lg:top-[var(--pos-offset,0px)] -mx-4 bg-[#fbf9f5]/95 px-4 pb-3 pt-1 backdrop-blur lg:-mx-6 lg:px-6">
          <div className="flex items-center gap-3">
            <h1 className="sr-only">Caja</h1>
            <label className="relative flex-1">
              <span className="sr-only">Buscar producto</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-canela" aria-hidden />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onSearchKey}
                placeholder="Buscar producto   ( / )"
                className="min-h-12 w-full rounded-2xl border border-cacao/15 bg-white pl-10 pr-10 text-[15px] placeholder:text-canela focus:border-fresa"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full hover:bg-vainilla-50" aria-label="Limpiar búsqueda">
                  <X className="size-4" />
                </button>
              )}
            </label>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto p-1" role="group" aria-label="Categorías">
            {[{ id: 'todas', name: 'Todo' }, ...(catalog?.categories ?? [])].map((c) => (
              <button
                key={c.id}
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors',
                  category === c.id ? 'border-cacao bg-cacao text-white' : 'border-cacao/15 bg-white text-cacao hover:border-cacao/40',
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {loadError && (
          <div className="rounded-2xl bg-fresa/10 p-4 text-fresa" role="alert">
            {catalog ? 'No se pudo actualizar el catálogo. Los precios visibles pueden haber cambiado.' : 'No se pudo cargar el catálogo.'} {loadError}{' '}
            <button className="min-h-11 font-semibold underline" onClick={load}>
              Reintentar
            </button>
          </div>
        )}
        {unavailable.length > 0 && (
          <div role="alert" className="mb-3 rounded-2xl bg-mango px-4 py-3">
            Hay productos retirados del catálogo en este pedido. El total solo incluye los disponibles.
            <button className="block min-h-11 font-semibold underline" onClick={() => setCart((cart) => cart.filter((l) => byId.has(l.productId)))}>
              Quitar los productos retirados
            </button>
          </div>
        )}
        {!catalog && !loadError && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} className="aspect-[4/5]" />
            ))}
          </div>
        )}
        {catalog && visible.length === 0 && (
          <div className="py-16 text-center text-canela" role="status">
            {catalog.products.length === 0 ? (
              <p>No hay productos a la venta. Pide a administración que active los productos con receta.</p>
            ) : (
              <>
                <p>{query ? `No encontramos productos para “${query}”.` : 'Esta categoría no tiene productos a la venta.'}</p>
                <button className="min-h-11 font-semibold underline" onClick={() => { setCategory('todas'); setQuery(''); searchRef.current?.focus() }}>
                  Ver todos los productos
                </button>
              </>
            )}
          </div>
        )}
        {catalog && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visible.map((p) => {
              const qty = order?.cart.find((l) => l.productId === p.id)?.quantity ?? 0
              const out = p.servings === 0
              return (
                <li key={p.id}>
                  <button
                    onClick={(e) => add(p, e.currentTarget.querySelector('[data-thumb]') as HTMLElement)}
                    disabled={out}
                    className={cn(
                      'group relative flex w-full flex-col overflow-hidden rounded-2xl border bg-white text-left transition-[transform,box-shadow] active:scale-[0.98]',
                      qty > 0 ? 'border-fresa ring-2 ring-fresa/25' : 'border-cacao/10 hover:shadow-md',
                      out && 'cursor-not-allowed opacity-60',
                    )}
                    aria-label={`Agregar ${p.name}, ${formatUSD(p.priceCents)} sin IVA${out ? ', agotado' : ''}`}
                  >
                    <div data-thumb className="relative aspect-[4/3] w-full bg-vainilla-50">
                      {p.imageUrl ? (
                        <Image src={p.imageUrl} alt="" fill sizes="(min-width:1280px) 18vw, (min-width:640px) 30vw, 48vw" className="object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center text-canela"><IceCreamBowl className="size-12" strokeWidth={1.5} aria-hidden /></div>
                      )}
                      {qty > 0 && (
                        <span className="absolute right-2 top-2 grid min-w-7 place-items-center rounded-full bg-fresa px-2 py-0.5 text-sm font-bold text-white tabular">{qty}</span>
                      )}
                      {out && <span className="absolute inset-x-2 bottom-2 rounded-lg bg-cacao/85 py-1 text-center text-xs font-semibold text-white">Agotado</span>}
                      {!out && p.servings <= 5 && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-mango px-2 py-0.5 text-xs font-semibold text-cacao">Quedan {p.servings}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-0.5 p-3">
                      <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{p.name}</span>
                      <span className="mt-auto text-[15px] font-bold tabular">{formatUSD(p.priceCents)}</span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <aside className="sticky top-[var(--pos-offset,0px)] hidden h-[calc(100dvh-var(--pos-offset,0px))] border-l border-cacao/10 bg-white lg:flex lg:flex-col" aria-label="Ticket">
        {ticket}
      </aside>

      {/* Celular y tablet vertical: barra con el total siempre visible + hoja inferior */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cacao/10 bg-white p-3 lg:hidden">
        <div className="flex items-center gap-3">
          <button ref={mobileTargetRef} onClick={() => setSheet(true)} aria-haspopup="dialog" aria-expanded={sheet} className="flex min-h-12 flex-1 items-center gap-3 rounded-2xl bg-vainilla-50 px-4 text-left" aria-label="Ver ticket" aria-describedby="resumen-pedido">
            <ShoppingBag className="size-5" aria-hidden />
            <span className="text-sm">{itemCount} {itemCount === 1 ? 'producto' : 'productos'}</span>
            <motion.span key={bump} initial={{ scale: 1 }} animate={{ scale: [1, 1.12, 1] }} className="ml-auto text-lg font-bold tabular">
              {formatUSD(totals.totalCents)}
            </motion.span>
          </button>
          <Button size="lg" disabled={!canCharge} onClick={() => setCharging(true)}>
            Cobrar
          </Button>
        </div>
      </div>
      <AnimatePresence>
        {sheet && (
            <motion.dialog
              ref={openMobileDialog}
              onClose={(e) => { if (!e.currentTarget.open) setSheet(false) }}
              onClick={(e) => { if (e.clientY < e.currentTarget.getBoundingClientRect().top) setSheet(false) }}
              className="fixed inset-x-0 bottom-0 top-auto m-0 flex max-h-[88dvh] w-full max-w-none flex-col rounded-t-3xl bg-white text-cacao backdrop:bg-cacao/40 lg:hidden"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 38 }}
              aria-label="Ticket"
            >
              <div className="flex justify-end px-3 pt-3">
                <button onClick={() => setSheet(false)} className="grid size-11 place-items-center rounded-full hover:bg-vainilla-50" aria-label="Cerrar ticket">
                  <X className="size-5" />
                </button>
              </div>
              {ticket}
            </motion.dialog>
        )}
      </AnimatePresence>
      <p id="resumen-pedido" className="sr-only" role="status" aria-atomic="true">
        {itemCount} {itemCount === 1 ? 'producto' : 'productos'}. Total {formatUSD(totals.totalCents)}.
      </p>

      {/* Bolitas en vuelo */}
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden>
        <AnimatePresence>
          {flyers.map((f) => {
            const size = 56
            const x0 = f.from.left + f.from.width / 2 - size / 2
            const y0 = f.from.top + f.from.height / 2 - size / 2
            const x1 = f.to.left + f.to.width / 2 - size / 2
            const y1 = f.to.top + 12
            return (
              <motion.div
                key={f.id}
                className="absolute left-0 top-0 overflow-hidden rounded-full border-2 border-white bg-vainilla shadow-lg"
                style={{ width: size, height: size }}
                initial={{ x: x0, y: y0, scale: 1.3, opacity: 1 }}
                animate={{ x: [x0, (x0 + x1) / 2, x1], y: [y0, Math.max(12, Math.min(y0, y1) - 90), y1], scale: [1.3, 1, 0.45], opacity: [1, 1, 0.2] }}
                transition={{ duration: 0.6, ease: 'easeInOut', times: [0, 0.45, 1] }}
                onAnimationComplete={() => setFlyers((all) => all.filter((x) => x.id !== f.id))}
              >
                {f.src && <Image src={f.src} alt="" width={56} height={56} unoptimized className="size-full object-cover" />}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {catalog && order && (
        <>
          <ChargeDialog
            open={charging}
            onClose={() => setCharging(false)}
            totals={totals}
            order={order}
            onPaid={onPaid}
            onStockError={() => {
              load()
              window.scrollTo({ top: 0 })
            }}
          />
          <DiscountDialog
            open={discountOpen}
            onClose={() => setDiscountOpen(false)}
            promotions={catalog.promotions}
            cartProductIds={lines.map((l) => l.product.id)}
            subtotalCents={totals.subtotalCents}
            current={order.discount}
            onApply={(d) => {
              setOrder((o) => (o ? { ...o, discount: d } : o))
              setDiscountOpen(false)
            }}
          />
        </>
      )}
    </div>
  )
}

function Ticket({
  lines, totals, discount, promoTitle, bump, targetRef, cashierName, onQty, onRemove, onClear, onDiscount, onRemoveDiscount, canCharge, onCharge,
}: {
  lines: { line: CartLine; product: PosProduct }[]
  totals: ReturnType<typeof computeTotals>
  discount: DiscountState
  promoTitle?: string
  bump: number
  targetRef: React.RefObject<HTMLDivElement | null>
  cashierName: string
  onQty: (id: string, d: number) => void
  onRemove: (id: string) => void
  onClear: () => void
  onDiscount: () => void
  onRemoveDiscount: () => void
  canCharge: boolean
  onCharge: () => void
}) {
  const discountLabel =
    discount.kind === 'promo' ? promoTitle ?? 'Promoción' : discount.kind === 'percent' ? `Descuento ${discount.value} %` : discount.kind === 'amount' ? 'Descuento' : null
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={targetRef} className="flex items-center justify-between border-b border-cacao/10 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold">Pedido</h2>
          <p className="text-xs text-canela">Atiende {cashierName} · precios sin IVA</p>
        </div>
        {lines.length > 0 && (
          <button onClick={onClear} className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm text-canela hover:bg-vainilla-50 hover:text-fresa">
            <RotateCcw className="size-4" aria-hidden /> Vaciar
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {lines.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 px-6 text-center text-canela">
            <ShoppingBag className="size-10 text-vainilla" aria-hidden />
            <p>Tu pedido está vacío. Elige un producto para empezar.</p>
            <p className="text-xs">Atajos: / buscar · Enter cobrar · F2 nueva venta</p>
          </div>
        ) : (
          <ul className="divide-y divide-cacao/5">
            <AnimatePresence initial={false}>
              {lines.map(({ line, product }) => (
                <motion.li
                  key={product.id}
                  layout
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16, height: 0 }}
                  className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-2 px-2 py-3"
                >
                  <div className="col-span-2 min-w-0">
                    <p className="font-semibold [overflow-wrap:anywhere]">{product.name}</p>
                    <p className="text-xs text-canela tabular">{formatUSD(product.priceCents)} c/u</p>
                  </div>
                  <div className="col-start-1 row-start-2 flex w-fit items-center rounded-xl border border-cacao/15">
                    <button onClick={() => onQty(product.id, -1)} className="grid size-11 place-items-center rounded-l-xl hover:bg-vainilla-50" aria-label={`Quitar uno de ${product.name}`}>
                      <Minus className="size-4" />
                    </button>
                    <span className="w-7 text-center font-semibold tabular" aria-label={`Cantidad ${line.quantity}`}>
                      {line.quantity}
                    </span>
                    <button onClick={() => onQty(product.id, 1)} className="grid size-11 place-items-center rounded-r-xl hover:bg-vainilla-50" aria-label={`Agregar uno de ${product.name}`}>
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <span className="col-span-2 text-right font-semibold tabular">{formatUSD(product.priceCents * line.quantity)}</span>
                  <button onClick={() => onRemove(product.id)} className="col-start-3 row-start-1 grid size-11 place-items-center rounded-xl text-canela hover:bg-fresa/10 hover:text-fresa" aria-label={`Eliminar ${product.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <div className="border-t border-cacao/10 bg-vainilla-50/40 px-5 py-4">
        {discountLabel ? (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-mango px-3 py-2 text-sm text-cacao">
            <Tag className="size-4" aria-hidden />
            <span className="flex-1 truncate font-semibold">{discountLabel}</span>
            <button onClick={onRemoveDiscount} className="grid size-11 place-items-center rounded-full hover:bg-cacao/10" aria-label="Quitar descuento">
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onDiscount}
            disabled={lines.length === 0}
            className="mb-3 flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-canela hover:bg-white hover:text-cacao disabled:opacity-50"
          >
            <Tag className="size-4" aria-hidden /> Promoción o descuento
          </button>
        )}
        <dl className="space-y-1 text-sm tabular">
          <Row label="Subtotal" value={formatUSD(totals.subtotalCents)} />
          {totals.discountCents > 0 && <Row label="Descuento" value={`− ${formatUSD(totals.discountCents)}`} />}
          <Row label={`IVA ${totals.ivaRateBp / 100} %`} value={formatUSD(totals.ivaCents)} />
        </dl>
        <div className="mt-2 flex items-baseline justify-between border-t border-cacao/10 pt-3">
          <span className="text-base font-semibold">Total</span>
          <motion.span key={bump} animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 0.3 }} className="origin-right text-3xl font-bold tabular">
            {formatUSD(totals.totalCents)}
          </motion.span>
        </div>
        <Button size="lg" className="mt-4 w-full text-lg" disabled={!canCharge} onClick={onCharge}>
          Cobrar {lines.length > 0 && formatUSD(totals.totalCents)}
        </Button>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-canela">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function SaleSuccess({ result, onNew }: { result: SaleResult; onNew: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'F2' || (e.key === 'Enter' && !(e.target as HTMLElement).closest('a,button'))) {
        e.preventDefault()
        onNew()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNew])
  return (
    <div className="flex min-h-[80dvh] items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-md rounded-3xl border border-cacao/10 bg-white p-8 text-center"
        role="status"
      >
        <CheckCircle2 className="mx-auto size-14 text-[#2f8a4c]" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold">Venta registrada</h1>
        <p className="mt-1 text-canela">
          Factura <span className="font-semibold text-cacao tabular">{result.invoiceDisplay}</span>
        </p>
        <dl className="mx-auto mt-6 max-w-xs space-y-1 text-left text-sm tabular">
          <Row label="Total cobrado" value={formatUSD(result.totals.totalCents)} />
          {result.changeCents !== undefined && (
            <div className="mt-3 rounded-2xl bg-mango px-4 py-3 text-center">
              <dt className="text-sm">Vuelto</dt>
              <dd className="text-3xl font-bold">{formatUSD(result.changeCents)}</dd>
            </div>
          )}
        </dl>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link href={`/panel/facturas/${result.invoiceId}/imprimir`} target="_blank" className={buttonClass('outline', 'lg')}>
            <Printer className="size-5" aria-hidden /> Imprimir
          </Link>
          <Button size="lg" onClick={onNew} autoFocus>
            Nueva venta
          </Button>
        </div>
        <p className="mt-3 text-xs text-canela">Enter o F2 para la siguiente venta</p>
      </motion.div>
    </div>
  )
}

