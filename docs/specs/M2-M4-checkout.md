# Spec · Punto de venta, pago simulado y emisión de factura (módulos 2, 3 y 4)

Es el flujo que decide el filtro de admisión. Se construye primero, feo pero correcto, y se pule después.

## Propósito

El cajero arma un pedido, aplica un descuento opcional, cobra con un método simulado y, si el pago se aprueba, en una sola transacción se crean la venta, la factura y el descuento de inventario.

## Rúbrica

- Filtro F5 (venta completa contra la BD) y F3 (módulos 2, 3 y 4).
- Funcionalidad y BD (35): totales al centavo, consistencia, estados de error.
- UI/UX (35): "facilidad de uso en caja".

## Criterios de aceptación

- [ ] Totales (subtotal, descuento, IVA, total) idénticos en el POS, la respuesta del servidor, la factura y el panel, al centavo.
- [ ] El servidor ignora precios enviados por el cliente: relee `price_cents` y el IVA vigente al cobrar.
- [ ] Cambiar un precio en el catálogo se ve en el POS sin recargar manualmente (refetch al enfocar la pestaña y cada 30 s, más el precio que devuelve el servidor al cobrar).
- [ ] Efectivo: calcula vuelto; si lo recibido es menor al total, el intento se guarda como `rechazado` y la venta no se crea.
- [x] Tarjeta: la tarjeta de prueba terminada en `0002` siempre se rechaza; `4242` siempre se aprueba. El rechazo queda guardado.
- [ ] Transferencia: exige referencia (6–20 caracteres alfanuméricos); una referencia ya usada en un pago aprobado da `409 REFERENCIA_DUPLICADA`.
- [x] Pago aprobado → existe exactamente una venta, una factura con número nuevo, sus líneas, su intento aprobado y sus movimientos de inventario.
- [x] Pago rechazado o falta de stock → no existe venta, ni factura, ni movimiento; sí existe el intento con su estado y motivo.
- [x] El mismo `checkoutId` y pedido devuelve la venta original. Un pedido distinto recibe `409 CONFLICTO` (verificado en libSQL local).
- [ ] Sin stock suficiente para una receta → `409 SIN_STOCK` nombrando el insumo y cuánto falta. El POS además marca como "agotado" lo que no se puede preparar ni una vez.
- [ ] Tras cobrar: pantalla de éxito con número de factura, vuelto (si aplica) y botones "Imprimir" y "Nueva venta".

## Reglas de cálculo (`src/lib/money.ts`, con tests)

```
subtotal   = Σ (unit_price_cents × quantity)
descuento  = porcentaje: floor(subtotal × pct / 100)      (pct entero 1–100)
             monto fijo: min(monto, subtotal)
             promoción de producto: floor(línea × pct / 100) sumado por línea
base       = subtotal − descuento
iva        = floor((base × iva_rate_bp + 5000) / 10000)   (redondeo mitad hacia arriba, enteros)
total      = base + iva
vuelto     = recibido − total
```

Un solo descuento por venta (manual o promoción). Precios del catálogo **sin IVA**; el sitio público muestra el precio con IVA calculado con la misma función.

Casos de test mínimos: pedido vacío (rechazado), descuento 100 %, IVA 0 %, IVA 15 % con base impar (por ejemplo 333 → 50), monto fijo mayor al subtotal, 10 líneas con cantidades altas.

## Regla de tarjeta de prueba (`src/lib/payment-rules.ts`)

| Tarjeta de prueba en la UI | last4 | Resultado | Motivo guardado |
|---|---|---|---|
| Visa de prueba que aprueba | 4242 | aprobado | — |
| Visa de prueba que rechaza | 0002 | rechazado | "Tarjeta de prueba rechazada (fondos insuficientes)" |

La UI muestra solo estos dos botones; no hay campo de número de tarjeta. Nunca se pide ni guarda un número real.

## Contrato · `POST /api/checkout`

Rol: cajero o admin.

```ts
// Request
{
  checkoutId: string,                      // UUID generado por el POS al abrir el pedido
  items: { productId: string, quantity: number }[],   // 1..50 líneas, quantity 1..99
  discount?: { type: 'percent' | 'amount', value: number, reason: string } // value en % o centavos
  promotionId?: string,                    // excluyente con discount
  customer?: { name: string, idNumber: string, email?: string, address?: string }, // ausente = Consumidor final
  payment:
    | { method: 'efectivo', cashReceivedCents: number }
    | { method: 'tarjeta', testCard: '4242' | '0002' }
    | { method: 'transferencia', reference: string }
}

// 201
{ saleId, invoiceId, invoiceNumber, invoiceDisplay: '001-001-000000042',
  totals: { subtotalCents, discountCents, taxableCents, ivaRateBp, ivaCents, totalCents },
  changeCents?: number }

// 200  mismo cuerpo si el checkoutId ya tenía venta (idempotencia)
// 402  { error: { code: 'PAGO_RECHAZADO', message, details: { attemptId } } }
// 409  SIN_STOCK { details: { faltantes: [{ supplyId, name, unit, needed, available }] } }
// 409  PRODUCTO_INACTIVO | REFERENCIA_DUPLICADA
// 422  VALIDACION
```

## Algoritmo del servicio (`src/server/services/checkout.ts`)

1. Validar con Zod. `requireRole(['cajero','admin'])`.
2. Si existe `sales.checkout_id = checkoutId`, comparar usuario, líneas agrupadas, cliente, pago y descuento o promoción. Devolver la venta (200) si coinciden o `409 CONFLICTO` si difieren.
3. Leer productos pedidos (activos), recetas, insumos, IVA vigente y la promoción si aplica. Producto inactivo → 409.
4. Calcular totales con `money.ts`.
5. Calcular consumo agregado por insumo: Σ (cantidad de línea × cantidad de receta), **sumando** si el mismo insumo aparece en varias líneas.
6. Prevalidar stock con lo leído. Si falta → guardar intento `error` con motivo "Sin stock: …" y responder 409.
7. Evaluar el pago con la regla (pura, sin BD). Si es rechazado → `INSERT payment_attempts (status='rechazado', sale_id NULL)` en una escritura propia y responder 402.
8. Pago aprobado → construir y ejecutar **un** `client.batch([...], 'write')`:
   1. `INSERT sales` solo si productos activos, nombres, precios, receta completa, insumos activos, IVA y promoción siguen vigentes. El resto del lote exige esa venta por su ID nuevo. Si cambió el catálogo devolver `409 CONFLICTO` sin cobrar.
   2. `INSERT sale_items` × líneas
   3. por insumo: `UPDATE supplies SET stock = stock - :q …` y `INSERT inventory_movements (type 'venta', quantity -:q, stock_after = (SELECT stock …))`
   4. `INSERT payment_attempts (status 'aprobado', sale_id)`
   5. `INSERT invoices (number = (SELECT COALESCE(MAX(number),0)+1 FROM invoices), status 'emitida', …)`
   6. `SELECT number FROM invoices WHERE id = :invoiceId` (última sentencia, para devolver el número)
9. Si el batch falla:
   - `CHECK constraint failed` sobre `supplies` → otra caja vendió antes: guardar intento `error` "Sin stock" y responder 409.
   - `UNIQUE … sales.checkout_id` → aplicar otra vez la comparación del paso 2.
   - `UNIQUE … transfer_reference` → 409 `REFERENCIA_DUPLICADA` y guardar intento `rechazado`.
   - Otro → guardar intento `error`, 500.
10. `revalidatePath('/panel')`.

Nunca uses `db.transaction` con lecturas y escrituras intercaladas a través de la red para esto: el batch es un solo viaje y no deja la transacción abierta si la función de Vercel se corta.

## UI del POS (`/panel/pos`)

- Escritorio/tablet horizontal: grilla de productos a la izquierda (tabs por categoría, buscador), ticket a la derecha. Celular: grilla a pantalla completa y ticket como hoja inferior con el total siempre visible.
- Tarjetas de producto grandes (mínimo 44 × 44 px táctiles), con foto, nombre y precio. Toque = +1. En el ticket: −/+ y eliminar.
- Atajos: `/` enfoca el buscador, `Enter` abre cobrar, `Esc` cierra diálogos, `F2` nueva venta.
- Diálogo "Cobrar": pestañas Efectivo (teclado numérico con billetes rápidos de $5, $10, $20 y "exacto"), Tarjeta (dos tarjetas de prueba), Transferencia (campo referencia). Cliente opcional plegado: "Consumidor final" por defecto.
- Estados: botón Cobrar con spinner y deshabilitado mientras se procesa (evita doble envío, además de la idempotencia). Error 402/409 en un aviso dentro del diálogo, sin perder el pedido.
- El pedido en curso se guarda en `localStorage` para sobrevivir a una recarga.

## Prueba del jurado (hacer en producción antes de grabar)

1. Vender 2 Copa Rosinelda + 1 Latte frío en efectivo con $20 → ver vuelto, factura N, stock bajó según receta, movimiento en historial, panel actualizado.
2. Mismo pedido con tarjeta `0002` → rechazo visible, intento guardado, ninguna factura nueva.
3. Reintentar con `4242` → factura N+1.
4. Bajar el stock de un insumo a casi cero e intentar vender → 409 con nombre del insumo.
