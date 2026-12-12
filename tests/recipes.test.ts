import { describe, expect, it } from 'vitest'
import { aggregateConsumption, findShortages, maxServings } from '@/lib/recipes'
import { ecuadorDayRange, ecuadorHour } from '@/lib/dates'
import { formatInvoiceNumber } from '@/lib/invoice-number'

const recipes = [
  { productId: 'copa', supplyId: 'vainilla', quantity: 120 },
  { productId: 'copa', supplyId: 'crema', quantity: 30 },
  { productId: 'latte', supplyId: 'leche', quantity: 200 },
  { productId: 'latte', supplyId: 'crema', quantity: 10 },
]

describe('recetas', () => {
  it('suma el mismo insumo entre líneas', () => {
    const c = aggregateConsumption([{ productId: 'copa', quantity: 2 }, { productId: 'latte', quantity: 1 }], recipes)
    expect(Object.fromEntries(c)).toEqual({ vainilla: 240, crema: 70, leche: 200 })
  })
  it('detecta faltantes con cuánto falta', () => {
    const s = findShortages(new Map([['crema', 70]]), [{ id: 'crema', name: 'Crema', unit: 'ml', stock: 50 }])
    expect(s).toEqual([{ supplyId: 'crema', name: 'Crema', unit: 'ml', needed: 70, available: 50 }])
  })
  it('maxServings', () => {
    expect(maxServings(recipes.filter((r) => r.productId === 'copa'), new Map([['vainilla', 250], ['crema', 1000]]))).toBe(2)
    expect(maxServings([], new Map())).toBe(0)
  })
})

describe('fechas y número de factura', () => {
  it('día de Ecuador es UTC−5', () => {
    const ms = Date.parse('2026-12-13T03:00:00Z') // 12/12 22:00 en Ecuador
    const { start, end } = ecuadorDayRange(ms)
    expect(new Date(start).toISOString()).toBe('2026-12-12T05:00:00.000Z')
    expect(end - start).toBe(86_400_000)
    expect(ecuadorHour(ms)).toBe(22)
  })
  it('formato 001-001-000000042', () => expect(formatInvoiceNumber(42)).toBe('001-001-000000042'))
})
