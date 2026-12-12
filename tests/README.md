# tests/ · Vitest

Solo lo que puede costar puntos si falla.

| Archivo | Qué prueba |
|---|---|
| `money.test.ts` | Totales, descuentos, IVA con redondeo, IVA 0 %, descuento 100 %, `parseUSD` |
| `payment-rules.test.ts` | 4242 aprueba, 0002 rechaza, efectivo insuficiente, vuelto exacto |
| `recipes.test.ts` | Consumo agregado cuando dos productos comparten insumo; faltantes |
| `checkout.int.test.ts` | Contra libSQL `file:` temporal: venta aprobada crea exactamente 1 venta, 1 factura, N movimientos; rechazo no crea nada salvo el intento; sin stock no crea nada; mismo `checkoutId` no duplica; números de factura consecutivos |
| `void-invoice.int.test.ts` | Anular devuelve el stock exacto; anular dos veces da 409 incluso en el mismo milisegundo |

`seed-guard.test.ts` comprueba el bloqueo del borrado remoto y las exclusiones de Git. `checkout.int.test.ts` también cubre cambios concurrentes de catálogo, conflictos de pedido y búsquedas por número de factura.

`pnpm test` debe estar en verde antes de cada deploy.
