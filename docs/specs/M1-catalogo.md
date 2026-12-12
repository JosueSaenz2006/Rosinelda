# Spec · Catálogo (módulo 1)

## Propósito

El admin crea, edita, activa y desactiva productos con precio, categoría, imagen (Vercel Blob) y receta. El POS y el sitio público leen de aquí.

## Rúbrica

Filtro F3 (módulo 1). Prueba: "Un cambio de precio se refleja de inmediato en el punto de venta." UI/UX: calidad visual del catálogo.

## Criterios de aceptación

- [ ] `/panel/catalogo`: tabla (escritorio) o tarjetas (celular) con foto, nombre, categoría, precio sin IVA y con IVA, estado y destacado. Filtro por categoría y estado; buscador.
- [ ] Crear y editar en un panel lateral (Sheet): nombre, slug autogenerado, categoría, descripción, precio en dólares (se guarda en centavos), destacado, activo, imagen y receta (ver `M5-inventario.md`).
- [ ] "Desactivar" en vez de borrar: un producto con ventas no se elimina nunca. Inactivo = no aparece en POS ni sitio.
- [ ] Imagen: arrastrar o elegir; vista previa; el navegador la reduce a 1600 px; el servidor la convierte a WebP 1200 px y la sube a Blob; reemplazar borra la anterior.
- [ ] Al guardar: `revalidatePath('/')`, `revalidatePath('/menu')`. El POS ve el precio nuevo en su siguiente refetch (≤ 30 s o al enfocar) y el servidor siempre cobra el precio vigente.
- [ ] Un producto sin receta muestra una advertencia "Sin receta: no descontará inventario" y no se puede activar sin receta (evita romper el módulo 5).
- [ ] Categorías sembradas (no hace falta CRUD de categorías).

## Contratos

```ts
// POST /api/products            (admin)
{ name, categoryId, description?, priceCents: int>=0, featured?: bool, active?: bool }
// → 201 { id, slug }

// PATCH /api/products/[id]      (admin)   cualquier subconjunto de los campos anteriores
// → 200 { id }

// POST /api/products/[id]/image (admin)   multipart: file (image/jpeg|png|webp, ≤ 4 MB)
// → 200 { imageUrl }

// GET /api/pos/catalog          (cajero, admin)
// → { ivaRateBp, categories: [...], products: [{ id, name, categoryId, priceCents, imageUrl, available: bool }] }
//   available = la receta se puede preparar al menos 1 vez con el stock actual
```

## Categorías (semilla)

Sabores · Conos y vasos · Copas · Frutas con crema · Granizados y frozen · Cafetería · Comida · Toppings

Las Bases piden sabores, conos, copas, toppings y bebidas; las fotos del cliente son de copas, frutas, granizados, cafetería y comida. Estas categorías cubren ambas cosas. El detalle de productos está en `X-datos-demo.md`.

## Casos borde

- Precio con coma o punto (`1,50` y `1.50`) → ambos válidos; se guarda `150`.
- Slug duplicado → sufijo `-2`.
- Desactivar un producto que está en un pedido abierto en el POS → el checkout responde `409 PRODUCTO_INACTIVO` y el POS lo marca en el ticket.
