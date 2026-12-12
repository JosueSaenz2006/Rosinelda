# src/lib/ · Funciones puras (cliente y servidor)

Sin acceso a BD ni a `process.env`. Todo con tests en `tests/`.

| Archivo | Contrato |
|---|---|
| `money.ts` | `computeTotals({ lines, discount, ivaRateBp })`, `formatUSD(cents)` (`$4,50` con `Intl.NumberFormat('es-EC', { currency: 'USD' })`), `parseUSD('1,50') → 150`, `priceWithIva(cents, bp)`. Reglas en `docs/specs/M2-M4-checkout.md` |
| `payment-rules.ts` | `evaluatePayment(payment, totalCents)` → `{ status, reason, changeCents? }`. Tarjeta 4242 aprueba, 0002 rechaza; efectivo insuficiente rechaza |
| `recipes.ts` | `aggregateConsumption(lines, recipes)` → `Map<supplyId, qty>` y `findShortages(consumption, stock)` |
| `dates.ts` | `ecuadorDayRange(date)` → `{ start, end }` en ms UTC (UTC−5 fijo), `formatEcuador(ms)` |
| `invoice-number.ts` | `formatInvoiceNumber(42) → '001-001-000000042'` |
| `validation.ts` | Esquemas Zod compartidos entre formularios y Route Handlers |
| `utils.ts` | `cn()` de shadcn |
