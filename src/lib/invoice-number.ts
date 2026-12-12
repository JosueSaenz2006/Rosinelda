/** Formato de comprobante ecuatoriano (solo presentación): 001-001-000000042. */
export function formatInvoiceNumber(n: number): string {
  return `001-001-${String(n).padStart(9, '0')}`
}
