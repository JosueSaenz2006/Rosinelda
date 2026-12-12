# Spec · Facturas: consulta, impresión y anulación (módulo 4)

La emisión ocurre en el checkout (`M2-M4-checkout.md`). Aquí está lo que pasa después.

## Rúbrica

Filtro F3 (módulo 4) y Funcionalidad y BD: "No se repiten números de factura. Anular una factura devuelve el stock."

## Criterios de aceptación

- [ ] `/panel/facturas`: tabla paginada (20 por página) con número, fecha y hora (Ecuador), cliente, método de pago, total y estado. Filtros: rango de fechas, estado, número.
- [ ] `/panel/facturas/[id]`: detalle completo (cliente o "Consumidor final", líneas, subtotal, descuento, IVA con su tasa, total, forma de pago, cajero). Si está anulada: banda roja con motivo, quién y cuándo.
- [ ] `/panel/facturas/[id]/imprimir`: versión ticket de 80 mm con CSS `@media print`, logo, datos del local desde `settings`, leyenda "Comprobante de demostración, sin validez tributaria". Botón que llama a `window.print()`.
- [ ] Anular (solo admin): diálogo con motivo obligatorio (mínimo 10 caracteres). Tras anular, la factura conserva su número, el stock de cada insumo vuelve a su valor previo y el historial muestra movimientos `anulacion`.
- [x] Si el mismo administrador anula dos veces en el mismo milisegundo, solo una solicitud repone el stock. La otra recibe `409 YA_ANULADA` (prueba local en `tests/void-invoice.int.test.ts`).
- [ ] Las ventas anuladas no cuentan en el panel.
- [ ] El cajero ve el botón Anular deshabilitado con el texto "Solo administrador"; la API le responde 403.

## Contrato · `POST /api/invoices/[id]/void`

```ts
// Request  { reason: string }        // 10..200 caracteres
// 200      { invoiceId, status: 'anulada', restored: [{ supplyId, name, quantity }] }
// 403 PROHIBIDO · 404 · 409 YA_ANULADA · 422
```

## Algoritmo (`src/server/services/void-invoice.ts`)

1. `requireRole(['admin'])`.
2. Leer factura y movimientos `venta` de su `sale_id`. Si `status = 'anulada'` → 409.
3. Dentro de un solo `client.batch([...], 'write')`, condicionar cada cambio de venta, stock y movimientos a `EXISTS (SELECT 1 FROM invoices WHERE id=:id AND status='emitida')`.
   - Marcar la venta como anulada.
   - Reponer el consumo original agrupado por insumo y registrar un movimiento `anulacion` por cada uno.
   - Al final, ejecutar `UPDATE invoices SET status='anulada', void_reason=:reason, voided_by=:userId, voided_at=:now WHERE id=:id AND status='emitida'`.
4. Si el último `UPDATE` afecta cero filas, otra solicitud ya anuló la factura. libSQL serializa los lotes de escritura, por lo que el segundo omitió todos los cambios. Responder `409 YA_ANULADA`.

El pago no se borra ni cambia: queda `aprobado` ligado a una venta `anulada`. El panel filtra por `sales.status`.
