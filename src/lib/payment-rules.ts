// Regla del pago simulado. Pura: sin BD ni red.

export const TEST_CARDS = {
  '4242': { label: 'Visa de prueba que aprueba', approves: true },
  '0002': { label: 'Visa de prueba que rechaza', approves: false },
} as const

export type TestCard = keyof typeof TEST_CARDS

export type PaymentInput =
  | { method: 'efectivo'; cashReceivedCents: number }
  | { method: 'tarjeta'; testCard: TestCard }
  | { method: 'transferencia'; reference: string }

export type PaymentResult = { status: 'aprobado' | 'rechazado'; reason: string | null; changeCents?: number }

export const CARD_DECLINED_REASON = 'Tarjeta de prueba rechazada (fondos insuficientes)'

export function evaluatePayment(payment: PaymentInput, totalCents: number): PaymentResult {
  switch (payment.method) {
    case 'efectivo': {
      if (payment.cashReceivedCents < totalCents) {
        return { status: 'rechazado', reason: 'Efectivo insuficiente para cubrir el total' }
      }
      return { status: 'aprobado', reason: null, changeCents: payment.cashReceivedCents - totalCents }
    }
    case 'tarjeta':
      return TEST_CARDS[payment.testCard].approves
        ? { status: 'aprobado', reason: null }
        : { status: 'rechazado', reason: CARD_DECLINED_REASON }
    case 'transferencia':
      return /^[A-Za-z0-9]{6,20}$/.test(payment.reference)
        ? { status: 'aprobado', reason: null }
        : { status: 'rechazado', reason: 'Referencia de transferencia inválida' }
  }
}
