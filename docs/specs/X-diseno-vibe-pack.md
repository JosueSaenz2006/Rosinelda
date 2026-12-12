# Spec · Diseño, marca y Vibe Pack

## Rúbrica

Filtro F4 (los dos elementos del Vibe Pack visibles). UI/UX (35): estética, accesibilidad, celular, caja, aplicación del Vibe Pack.

## Vibe Pack

| Elemento | Qué es en nuestro caso | Fuente |
|---|---|---|
| Identidad visual | Logo `rosinelda_logo_Color.svg` + los 7 colores de la Guía visual | Guía visual; mensaje fijado de Adrián del 11/12 9:54 ("el VibePack era directamente el drive que proporciona Rosinelda") |
| Interacción | **Elegida por nosotros** (nadie la entregó). Recomendación abajo | Bases, sección 5: "micro-animación o componente (modo oscuro, menú lateral animado, parallax…)" |

### Interacción recomendada: "Scoop" (una sola, bien hecha)

1. **Menú lateral animado del panel**: se abre y colapsa con resorte (`motion`), íconos que muestran su nombre al colapsar, indicador de sección que se desliza. Es literalmente un ejemplo de las Bases: nadie puede discutir que cumple.
2. **Bola que cae al ticket en el POS**: al tocar un producto, una miniatura circular "salta" al ticket y el total hace un pequeño rebote. Refuerza "facilidad de uso en caja" y se ve muy bien en el video.

Si el tiempo aprieta, solo el punto 1. Respeta `prefers-reduced-motion`. En el pitch se nombra explícitamente: "La interacción del Vibe Pack es el menú lateral animado y la animación de agregar al ticket".

Descartado: modo oscuro. Duplica la validación de contraste de 7 colores de marca y no da más puntos que el menú.

## Tokens (Tailwind 4, `src/app/globals.css`)

```css
@theme {
  --color-cacao:   #61340E;  /* Marrón principal: títulos, texto, banda */
  --color-canela:  #875C38;  /* Marrón claro: texto secundario, detalles */
  --color-vainilla:#D9C090;  /* Beige: fondos suaves, tarjetas */
  --color-fresa:   #BB1F34;  /* Rojo: botones y llamadas a la acción */
  --color-mango:   #FBD356;  /* Amarillo: promociones, resaltados */
  --color-hielo:   #7DCBE3;  /* Celeste: fondos frescos, detalles */
  --color-crema:   #FFFFFF;  /* Blanco: fondo principal */
  --font-sans: var(--font-open-sans), system-ui, sans-serif;
  --radius-card: 1.25rem;
}
```

Los nombres son nuestros; los HEX son los de la Guía, exactos.

## Contraste medido (WCAG 2.1)

| Combinación | Ratio | Uso permitido |
|---|---|---|
| Cacao sobre blanco | 10.5 | Cualquier texto |
| Canela sobre blanco | 5.8 | Texto normal |
| Blanco sobre fresa | 6.3 | Botones primarios |
| Cacao sobre vainilla | 5.9 | Texto sobre tarjetas beige |
| Cacao sobre mango | 7.3 | Insignias de promoción |
| Cacao sobre hielo | 5.8 | Texto sobre bloques celestes |
| Fresa sobre mango | 4.3 | Solo texto grande (≥ 18 px negrita) |
| Canela sobre vainilla | 3.3 | Solo texto grande |
| Fresa sobre vainilla | 3.5 | Solo texto grande |
| Mango sobre blanco | 1.4 | **Nunca texto** |
| Hielo sobre blanco | 1.8 | **Nunca texto** |

## Reglas de diseño

- Sitio público: alegre y con fotos grandes. Fondo crema, bloques alternos en vainilla y hielo, CTA en fresa, promociones en mango. Frutas PNG transparentes de la carpeta "Links" como decoración en el hero (con `aria-hidden`).
- Panel y POS: sobrios. Fondo blanco, barra lateral cacao con texto crema, acentos fresa solo en acciones primarias. La marca se nota sin cansar a quien cobra 8 horas.
- El texto "Rosinelda" siempre como el SVG, nunca escrito con una fuente (Guía visual).
- Fuente: Open Sans (respaldo oficial de la Guía). `MyriadPro-Bold.otf` no se sube al repo.
- Tamaños táctiles ≥ 44 px, foco visible (anillo fresa de 2 px), `aria-label` en botones de solo ícono, `lang="es"`.
- Estados en todo: esqueleto al cargar, vacío con acción, error con causa y siguiente paso.
- Puntos de quiebre a probar: 375, 768 (tablet vertical del POS), 1024, 1440.

## Assets

| Archivo | Destino | Nota |
|---|---|---|
| `rosinelda_logo_Color.svg` | `public/brand/rosinelda-logo.svg` | Optimizar con SVGO sin cambiar colores |
| Logo circular (foto de perfil) | `public/brand/rosinelda-circle.png` | Favicon y Open Graph |
| `Links/FRUTAS ALTA-03.png`, `FRUTAS DESENFOCADAS-03.png` | Blob o `public/brand/` en WebP | Decoración del hero |
| 24 fotos de producto | Blob vía `scripts/prepare-images.ts` | No en el repo |
