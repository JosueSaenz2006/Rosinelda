# src/server/services/ · Reglas de negocio

Funciones que reciben datos ya validados y un contexto `{ userId, now }` (inyectar `now` permite que el seed genere ventas históricas con el mismo código).

| Archivo | Responsabilidad | Spec |
|---|---|---|
| `checkout.ts` | `checkout(input, ctx)`: totales, consumo por receta, pago simulado, batch atómico, idempotencia | M2-M4 |
| `void-invoice.ts` | `voidInvoice(id, reason, ctx)`: batch con reversa de stock | M4 |
| `invoices.ts` | Lista, detalle, datos para imprimir | M4 |
| `catalog.ts` | CRUD de productos, disponibilidad para el POS, catálogo público | M1, M8 |
| `images.ts` | `sharp` → WebP → `put()`/`del()` de Vercel Blob | M1, M8 |
| `inventory.ts` | Insumos, ingreso, ajuste, historial, recetas, stock bajo | M5 |
| `dashboard.ts` | `getDashboard({ from, to })` en un batch de lectura | M6 |
| `promotions.ts` | CRUD y promociones vigentes | M8 |
| `settings.ts` | Leer/escribir settings tipados (IVA, contacto) | M2, M8 |

Reglas:
- Toda escritura de stock va acompañada de su movimiento en el mismo batch.
- Los errores de negocio se lanzan como `ApiError` con los códigos de `docs/03-arquitectura.md`.
- `checkout.ts` y `void-invoice.ts` tienen tests de integración con libSQL en archivo local.
