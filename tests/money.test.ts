import { describe, expect, it } from 'vitest'
import { computeIva, computeTotals, formatUSD, parseUSD, priceWithIva } from '@/lib/money'

const L = (productId: string, unitPriceCents: number, quantity: number) => ({ productId, unitPriceCents, quantity })

describe('computeTotals', () => {
  it('pedido vacío da todo en cero', () => {
    expect(computeTotals({ lines: [], ivaRateBp: 1500 })).toMatchObject({ subtotalCents: 0, totalCents: 0 })
  })
  it('IVA 15 % con base impar redondea mitad hacia arriba (333 → 50)', () => {
    expect(computeIva(333, 1500)).toBe(50)
    expect(computeTotals({ lines: [L('a', 333, 1)], ivaRateBp: 1500 }).totalCents).toBe(383)
  })
  it('IVA 0 %', () => {
    const t = computeTotals({ lines: [L('a', 450, 2)], ivaRateBp: 0 })
    expect(t).toMatchObject({ subtotalCents: 900, ivaCents: 0, totalCents: 900 })
  })
  it('2 Copa Rosinelda + 1 Latte frío', () => {
    const t = computeTotals({ lines: [L('copa', 450, 2), L('latte', 250, 1)], ivaRateBp: 1500 })
    expect(t).toEqual({ subtotalCents: 1150, discountCents: 0, taxableCents: 1150, ivaRateBp: 1500, ivaCents: 173, totalCents: 1323 })
  })
  it('descuento 100 % deja total 0', () => {
    const t = computeTotals({ lines: [L('a', 450, 2)], discount: { type: 'percent', value: 100 }, ivaRateBp: 1500 })
    expect(t).toMatchObject({ discountCents: 900, taxableCents: 0, ivaCents: 0, totalCents: 0 })
  })
  it('porcentaje usa floor', () => {
    expect(computeTotals({ lines: [L('a', 333, 1)], discount: { type: 'percent', value: 10 }, ivaRateBp: 0 }).discountCents).toBe(33)
  })
  it('monto fijo mayor al subtotal se limita al subtotal', () => {
    const t = computeTotals({ lines: [L('a', 300, 1)], discount: { type: 'amount', value: 5000 }, ivaRateBp: 1500 })
    expect(t).toMatchObject({ discountCents: 300, totalCents: 0 })
  })
  it('promoción de producto descuenta solo sus líneas', () => {
    const t = computeTotals({ lines: [L('a', 375, 3), L('b', 250, 1)], discount: { type: 'promo', percent: 20, productId: 'a' }, ivaRateBp: 1500 })
    expect(t.discountCents).toBe(225)
    expect(t.taxableCents).toBe(1125 + 250 - 225)
  })
  it('promoción de pedido aplica al subtotal', () => {
    expect(computeTotals({ lines: [L('a', 1000, 1)], discount: { type: 'promo', percent: 15, productId: null }, ivaRateBp: 0 }).discountCents).toBe(150)
  })
  it('10 líneas con cantidades altas cuadran', () => {
    const lines = Array.from({ length: 10 }, (_, i) => L(`p${i}`, 99 + i * 37, 99))
    const t = computeTotals({ lines, ivaRateBp: 1500 })
    expect(t.subtotalCents).toBe(lines.reduce((a, l) => a + l.unitPriceCents * 99, 0))
    expect(t.totalCents).toBe(t.taxableCents + t.ivaCents)
    expect(Number.isInteger(t.ivaCents)).toBe(true)
  })
})

describe('formatos', () => {
  it('formatUSD usa coma decimal', () => {
    expect(formatUSD(450)).toMatch(/4,50/)
  })
  it('parseUSD', () => {
    expect(parseUSD('1,50')).toBe(150)
    expect(parseUSD('$ 20')).toBe(2000)
    expect(parseUSD('3.5')).toBe(350)
    expect(parseUSD('abc')).toBeNull()
  })
  it('priceWithIva', () => {
    expect(priceWithIva(450, 1500)).toBe(518)
  })
})
