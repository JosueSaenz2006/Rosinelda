import { describe, expect, it } from 'vitest'
import { CARD_DECLINED_REASON, evaluatePayment } from '@/lib/payment-rules'

describe('evaluatePayment', () => {
  it('4242 aprueba', () => expect(evaluatePayment({ method: 'tarjeta', testCard: '4242' }, 1000).status).toBe('aprobado'))
  it('0002 rechaza con motivo', () =>
    expect(evaluatePayment({ method: 'tarjeta', testCard: '0002' }, 1000)).toEqual({ status: 'rechazado', reason: CARD_DECLINED_REASON }))
  it('efectivo exacto aprueba con vuelto 0', () => expect(evaluatePayment({ method: 'efectivo', cashReceivedCents: 1323 }, 1323).changeCents).toBe(0))
  it('efectivo de $20 da vuelto', () => expect(evaluatePayment({ method: 'efectivo', cashReceivedCents: 2000 }, 1323).changeCents).toBe(677))
  it('efectivo insuficiente rechaza', () => expect(evaluatePayment({ method: 'efectivo', cashReceivedCents: 1000 }, 1323).status).toBe('rechazado'))
  it('transferencia con referencia válida aprueba', () => expect(evaluatePayment({ method: 'transferencia', reference: 'ABC12345' }, 1).status).toBe('aprobado'))
  it('transferencia con referencia corta rechaza', () => expect(evaluatePayment({ method: 'transferencia', reference: 'AB1' }, 1).status).toBe('rechazado'))
})
