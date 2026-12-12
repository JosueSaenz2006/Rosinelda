// Dinero en centavos enteros. Nunca floats para montos.

export type Line = { productId: string; unitPriceCents: number; quantity: number }

export type DiscountInput =
  | { type: 'percent'; value: number }
  | { type: 'amount'; value: number }
  | { type: 'promo'; percent: number; productId: string | null }
  | null
  | undefined

export type Totals = {
  subtotalCents: number
  discountCents: number
  taxableCents: number
  ivaRateBp: number
  ivaCents: number
  totalCents: number
}

export function lineTotal(l: Line): number {
  return l.unitPriceCents * l.quantity
}

export function computeDiscount(lines: Line[], subtotal: number, discount: DiscountInput): number {
  if (!discount) return 0
  if (discount.type === 'percent') return Math.floor((subtotal * clampInt(discount.value, 0, 100)) / 100)
  if (discount.type === 'amount') return Math.min(Math.max(0, Math.trunc(discount.value)), subtotal)
  const pct = clampInt(discount.percent, 0, 100)
  if (discount.productId === null) return Math.floor((subtotal * pct) / 100)
  return lines
    .filter((l) => l.productId === discount.productId)
    .reduce((acc, l) => acc + Math.floor((lineTotal(l) * pct) / 100), 0)
}

/** IVA con redondeo mitad hacia arriba en enteros: floor((base × bp + 5000) / 10000). */
export function computeIva(baseCents: number, ivaRateBp: number): number {
  return Math.floor((baseCents * ivaRateBp + 5000) / 10000)
}

export function computeTotals(input: { lines: Line[]; discount?: DiscountInput; ivaRateBp: number }): Totals {
  const subtotalCents = input.lines.reduce((acc, l) => acc + lineTotal(l), 0)
  const discountCents = computeDiscount(input.lines, subtotalCents, input.discount)
  const taxableCents = subtotalCents - discountCents
  const ivaCents = computeIva(taxableCents, input.ivaRateBp)
  return { subtotalCents, discountCents, taxableCents, ivaRateBp: input.ivaRateBp, ivaCents, totalCents: taxableCents + ivaCents }
}

/** Precio al público con IVA, misma regla de redondeo que la factura. */
export function priceWithIva(priceCents: number, ivaRateBp: number): number {
  return priceCents + computeIva(priceCents, ivaRateBp)
}

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })

export function formatUSD(cents: number): string {
  return usd.format(cents / 100)
}

/** '1,50' | '1.50' | '$ 2' → centavos. Devuelve null si no es un monto válido. */
export function parseUSD(text: string): number | null {
  const clean = text.replace(/[$\s]/g, '').replace(',', '.')
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null
  const [ent, dec = ''] = clean.split('.')
  return Number(ent) * 100 + Number(dec.padEnd(2, '0'))
}

export function formatPercentBp(bp: number): string {
  return `${(bp / 100).toLocaleString('es-EC', { maximumFractionDigits: 2 })} %`
}

function clampInt(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.trunc(n)))
}
