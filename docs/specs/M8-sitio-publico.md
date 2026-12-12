# Spec · Sitio promocional (módulo 8)

## Propósito

Página pública sin login que presenta el local, su catálogo, sus promociones y su contacto, todo leído de la BD.

## Rúbrica

Filtro F3. Prueba: "Un producto o promoción modificado en el panel aparece en el sitio público." UI/UX (35): "calidad del sitio promocional", responsive, Vibe Pack. Guía visual: "viva, que llame la atención desde el primer vistazo".

## Contenido y origen de cada dato

| Bloque | Contenido | Origen | ¿Real o demo? |
|---|---|---|---|
| Hero | Logo SVG, "El placer de saborear", "Heladería · Frutería · Cafetería", "Desde 1988", foto destacada, botón "Ver el menú" | Logo y portada de redes del cliente | Real (carpeta del cliente) |
| Presentación | Texto corto del local, sello "100 % natural", fruta fresca | `settings.about` | Redactado a partir de la portada y el logo; se marca como texto de ejemplo editable |
| Destacados | Productos con `featured = 1` | `products` | Fotos reales, precios demo |
| Helado del día | Sabor más vendido en 7 días | consulta del panel | Calculado |
| Promociones | Promociones activas y vigentes | `promotions` | Demo |
| Menú (`/menu`) | Productos activos por categoría, filtro por categoría, precio con IVA | `products`, `categories`, `settings.iva_rate_bp` | Fotos reales, precios demo |
| Contacto | Dirección, teléfono, WhatsApp, redes, horario | `settings` | **Demo**: la carpeta no trae ninguno de estos datos. Mostrar una nota discreta "Datos de contacto de demostración" mientras `settings.demo_notice = '1'` |
| Pie | Logo, redes, "Sitio de demostración para VIBETHON 2026" | — | — |

No uses dirección, teléfonos ni datos sacados de internet: no vienen en los archivos del reto.

## Criterios de aceptación

- [ ] `/` y `/menu` son Server Components con `revalidate = 60`; guardar un producto o promoción llama `revalidatePath` y el cambio se ve al recargar.
- [ ] `/panel/promociones` (admin): CRUD de promociones con título, descripción, imagen (Blob), descuento opcional, producto opcional, vigencia y activo.
- [ ] `/panel/configuracion` (admin): editar textos de presentación y contacto, y el IVA.
- [ ] Imágenes con `next/image`, `sizes` correctos y `priority` solo en el hero.
- [ ] Lighthouse móvil: Accesibilidad ≥ 95, Rendimiento ≥ 85 en `/`.
- [ ] Enlace "Personal" discreto en el pie hacia `/login`.
- [ ] Metadatos: título, descripción, Open Graph con el logo; `lang="es"`.

## Prueba del jurado

1. Cambiar el precio de "Copa Rosinelda" en el panel → recargar `/menu` → precio nuevo.
2. Crear una promoción "2x1 en granizados" → aparece en `/`.
3. Desactivar un producto → desaparece de `/menu`.
