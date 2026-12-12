# La Rosinelda · Gestión y sitio web

> VIBETHON 2026 · IEEE Computer Society UTN SBC · Reto individual de 72 horas.
> README de entrega. Solo quedan pendientes la URL de producción y el enlace del video.

Aplicación web para La Rosinelda, heladería · frutería · cafetería de Ibarra desde 1988: punto de venta, pagos simulados, facturación, inventario con recetas, panel de gestión, roles y sitio promocional, todo sobre Turso.

- **Producción:** PENDIENTE (URL de Vercel)
- **Video:** PENDIENTE (YouTube)

## Credenciales de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@rosinelda.demo` | `Admin2026!` |
| Cajero | `cajero@rosinelda.demo` | `Cajero2026!` |

Tarjetas de prueba en el cobro: terminada en **4242** aprueba, terminada en **0002** rechaza.

## Stack

Next.js 16 (App Router, TypeScript) · Turso (libSQL) con Drizzle ORM · Vercel (frontend y rutas de API) · Vercel Blob (imágenes) · Tailwind CSS 4 (componentes propios accesibles) · jose + bcryptjs · Zod · Recharts · motion · Vitest. Detalle y motivos en `docs/02-stack.md`.

## Mapa de la base de datos

```mermaid
erDiagram
  users ||--o{ sales : registra
  users ||--o{ inventory_movements : registra
  categories ||--o{ products : agrupa
  products ||--o{ recipe_items : "receta"
  supplies ||--o{ recipe_items : "se usa en"
  supplies ||--o{ inventory_movements : "historial"
  sales ||--|{ sale_items : contiene
  products ||--o{ sale_items : "vendido como"
  sales ||--o{ payment_attempts : "intentos"
  sales ||--|| invoices : "factura"
  sales ||--o{ inventory_movements : "descuenta"
  promotions }o--o| products : "aplica a"
  sales }o--o| promotions : "usa"
```

| Tabla | Para qué sirve |
|---|---|
| `users` | Personal con rol `admin` o `cajero`; contraseña con bcrypt. |
| `settings` | Clave/valor: tarifa de IVA (puntos básicos), textos y contacto del sitio, aviso de demo. |
| `categories` | Categorías del menú y de la caja. |
| `products` | Productos con precio **sin IVA** en centavos, foto en Blob, activo y destacado. |
| `supplies` | Insumos con stock en g, ml o unidades y stock mínimo. `CHECK (stock >= 0)`. |
| `recipe_items` | Receta por porción: cuánto de cada insumo consume un producto. |
| `sales` / `sale_items` | Venta y sus líneas con nombre y precio copiados al momento. `checkout_id UNIQUE` evita ventas duplicadas por doble clic. |
| `payment_attempts` | Cada intento de pago, aprobado o rechazado (los rechazados se guardan fuera de la transacción). |
| `invoices` | Factura con número secuencial `UNIQUE`, datos del cliente, totales e IVA; se anula sin borrar. |
| `inventory_movements` | Historial de ingresos, ventas, anulaciones y ajustes, con el stock que quedó. |
| `promotions` | Promociones con descuento opcional, producto opcional, vigencia e imagen. |

Esquema completo en `src/server/db/migrations/0000_init.sql` y explicación en `docs/04-base-de-datos.md`.

Garantías del diseño:
- Una venta, sus líneas, su pago aprobado, su factura y sus movimientos de inventario se guardan en una sola transacción (`batch` de libSQL en modo `write`). Si algo falla, no queda nada.
- Los intentos de pago rechazados se guardan aparte, para que no se pierdan en el rollback.
- `CHECK (stock >= 0)` impide vender sin stock, incluso con dos cajas a la vez.
- Número de factura `UNIQUE` y secuencial; anular conserva el número y devuelve el stock.
- Precios y nombres copiados en cada línea de venta: cambiar el catálogo no altera ventas pasadas.
- Dinero en centavos enteros; IVA configurable (15 % por defecto) guardado en puntos básicos.

## Cómo probar (recorrido para el jurado)

1. Abre la URL de producción: portada con promociones vigentes, helado del día y destacados. `/menu` muestra todo el catálogo con precio **con IVA**.
2. En el pie, entra a **Personal** e inicia sesión como cajero. Llegas a la **caja**.
3. Toca productos para armar el pedido (la bola de helado vuela al ticket). Busca con la tecla `/`. Aplica un descuento o una promoción.
4. **Cobrar**: efectivo calcula el vuelto; tarjeta **4242** aprueba y **0002** rechaza (el intento rechazado queda registrado y el pedido no se pierde); transferencia pide referencia.
5. Venta aprobada: se ve el número de factura `001-001-…`, el botón **Imprimir** abre el comprobante de 80 mm.
6. Intenta vender más de lo que alcanza el inventario (por ejemplo bananos, que quedan 2): la caja lo impide y el servidor responde `SIN_STOCK` con los insumos que faltan.
7. Como cajero, abre `/panel/catalogo`: aparece "Esta sección es solo para administración". Por API también se bloquea:
   ```bash
   curl -X PATCH https://<tu-url>/api/products/prod-copa-rosinelda \
     -H 'content-type: application/json' -b 'rs_session=<cookie del cajero>' -d '{"priceCents":1}'
   # → 403 {"error":{"code":"PROHIBIDO",...}}
   ```
8. Cierra sesión y entra como administrador: **Panel** con ventas de hoy, 7 y 30 días, más vendidos, formas de pago, insumos por reponer y últimas facturas.
9. **Facturas**: busca, abre una y **anúlala** con un motivo. El número se conserva y el inventario vuelve (se ve en "Movimientos de inventario").
10. **Inventario**: filtra "Solo bajo mínimo", registra un ingreso y un ajuste, revisa el historial con enlace a cada factura.
11. **Catálogo**: cambia el precio de "Copa Rosinelda", sube una foto (se guarda en Vercel Blob) y edita la receta. Recarga `/menu`: el precio nuevo aparece.
12. **Promociones**: crea "2x1 en granizados" y recarga `/`: aparece en la portada. **Configuración**: cambia el IVA o los textos del sitio.

Pruebas automáticas: `pnpm test` (59 pruebas de dinero, IVA, descuentos, recetas, stock, concurrencia, facturación, fechas de Ecuador y protección del seed).

## Uso de inteligencia artificial

- **Desarrollo guiado por specs.** Antes de escribir código se redactó `docs/` (rúbrica, stack, arquitectura, base de datos, plan de 48 h) y una spec por módulo en `docs/specs/` con criterios de aceptación y la prueba del jurado. Cada carpeta tiene un `README.md` de contexto.
- **`AGENTS.md` y `CLAUDE.md`** son el contrato para los agentes de código (Claude Code y Codex): reglas de dinero en centavos, transacción única de venta, permisos por rol, marca y accesibilidad.
- **Implementación con Claude Code** (modelo Claude de Anthropic), fase por fase, verificando cada una con `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build`.
- **Verificación local con Codex.** Pruebas de integración con libSQL, recorrido del jurado en Chromium, ajustes de accesibilidad y correcciones de concurrencia, impresión y actualización de precios. El despliegue y la verificación en producción siguen pendientes.
- Ningún dato del negocio (precios, contacto, horario) se tomó de internet: lo que no venía en la carpeta del cliente está marcado como demostración.

## Datos de demostración

La carpeta entregada por el cliente incluye marca, logo, colores y fotos de producto, pero **no** precios, sabores, insumos, recetas, horarios ni datos de contacto. Todos esos datos son de demostración, los carga `scripts/seed.ts` y el sitio público lo indica. RUC, cédulas, clientes, pagos y ventas son ficticios.

## Desarrollo local

```bash
pnpm install
cp .env.example .env.local      # usar file:local.db y un SESSION_SECRET aleatorio de 32+ caracteres
pnpm db:migrate
pnpm db:seed                    # borra y recarga la base de demostración
pnpm dev
```

Sin token de Blob se usan las fotos locales de `public/products/`. La subida de fotos desde el panel requiere Blob. Para trabajar sin Turso usa un archivo local, `TURSO_DATABASE_URL=file:local.db` y cualquier `SESSION_SECRET` de 32 caracteres o más (`openssl rand -hex 32`).

## Despliegue en Vercel

1. Crea la base en Turso (`turso db create rosinelda`) y copia la URL `libsql://…` y un token (`turso db tokens create rosinelda`).
2. Importa el repositorio en Vercel. En **Storage** crea un **Blob store** y conéctalo al proyecto (agrega `BLOB_READ_WRITE_TOKEN`).
3. En **Settings → Environment Variables** agrega `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` y `SESSION_SECRET`.
4. Con la base de demostración seleccionada en `.env.local`, ejecuta `pnpm db:migrate` y `pnpm images:prepare` para subir las 20 fotos a Blob. Solo si puedes **borrar todos los datos de esa base**, usa `pnpm db:seed --allow-production-reset`. Sin el indicador, el seed bloquea bases remotas y entornos de producción.
5. Despliega. La portada y el menú se regeneran cada 60 s y al guardar cambios desde el panel.

## Decisiones tomadas por defecto

- La caja muestra precios **sin IVA** y suma el IVA en el ticket; el sitio público muestra precios **con IVA**.
- Un producto nuevo nace inactivo y no se puede activar sin receta (si no, vendería sin descontar inventario).
- Promoción sin producto = descuento sobre todo el pedido; sin porcentaje = solo anuncio en la portada.
- "Helado del día" = sabor más vendido de los últimos 7 días (en el panel, el de hoy).
- Anular facturas, editar catálogo, promociones, IVA e inventario es solo de administración; el cajero vende, ve facturas e inventario.
- Comprobante de 80 mm con la leyenda "documento de demostración sin validez tributaria".
- Tipografía Open Sans (libre) en lugar de Myriad Pro, cuya licencia no permite incluirla en el repositorio.

## Estructura

Ver `AGENTS.md` (mapa del repo) y el `README.md` de cada carpeta.
