# Spec · Inventario y recetas (módulo 5)

## Propósito

Controlar insumos (no productos terminados). Cada producto tiene una receta; cada venta descuenta los insumos de su receta; sin stock no se vende.

## Rúbrica

Filtro F3 y F5. Prueba: "Cada venta descuenta los insumos de su receta. Sin stock suficiente no se puede vender."

## Criterios de aceptación

- [ ] `/panel/inventario`: tabla de insumos con nombre, unidad, stock actual, mínimo y una barra de nivel. Los que están en o bajo el mínimo aparecen primero, con insignia roja "Stock bajo".
- [ ] Alerta global: un aviso en la barra del panel con el número de insumos bajos, visible para admin y cajero.
- [ ] Ingreso de mercadería (admin): cantidad positiva y nota ("Compra a proveedor"). Crea movimiento `ingreso`.
- [ ] Ajuste (admin): cantidad con signo y motivo obligatorio. Crea movimiento `ajuste`. No puede dejar stock negativo (lo impide el `CHECK`).
- [ ] Historial por insumo: fecha, tipo, cantidad con signo, stock resultante, usuario, enlace a la factura si viene de una venta o anulación.
- [ ] Crear y editar insumo (admin): nombre, unidad (g, ml, unidad), mínimo. El stock inicial se carga como un ingreso, no editando el número.
- [ ] Editor de receta dentro del formulario del producto: filas insumo + cantidad por unidad de producto, mostrando la unidad.
- [ ] El cajero ve el inventario en solo lectura; la API le responde 403 al escribir.
- [ ] Sugerencia de reposición (idea opcional del anexo, barata): para cada insumo bajo, "Reponer al menos X" = `min_stock × 2 − stock`.

## Contratos

```ts
// POST  /api/supplies                 (admin) { name, unit, minStock, initialStock? }  → 201
// PATCH /api/supplies/[id]            (admin) { name?, minStock?, active? }            → 200
// POST  /api/supplies/[id]/entries    (admin) { type: 'ingreso' | 'ajuste', quantity: int≠0, note: string } → 200 { stock }
// PUT   /api/products/[id]/recipe     (admin) { items: [{ supplyId, quantity: int>0 }] } → 200
```

Ingreso y ajuste: un `batch` con `UPDATE supplies SET stock = stock + :q` y el `INSERT` del movimiento con `stock_after`. Un ajuste que deja stock negativo falla por el `CHECK` → 409 con mensaje claro.

Receta: un `batch` con `DELETE FROM recipe_items WHERE product_id = :id` + `INSERT` de las filas nuevas. Un insumo repetido en el formulario se suma antes de guardar.

## Casos borde

- Producto vendido en varias líneas o productos distintos que comparten insumo → el consumo se suma por insumo antes de validar (ver checkout, paso 5).
- Cambiar una receta no altera movimientos pasados: la anulación revierte los movimientos guardados, no la receta actual.
- Insumo desactivado que está en una receta activa → advertencia al desactivar.
