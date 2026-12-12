# 05 · Plan de construcción (sábado 12, 00:00 → domingo 13, 23:59, hora de Ecuador)

Quedan unas 48 horas y ya pasaron 24 de las 72 sin código. El orden sigue lo que elimina en el filtro, no lo que se ve bonito.

**Reglas del plan**

- Cada fase termina en producción (Vercel + Turso), no en local.
- No se empieza una fase sin cerrar el criterio de salida de la anterior.
- Congelamiento de funciones: **domingo 15:00**. Después solo arreglos, README y video.
- Entrega del formulario: **domingo 21:00** como meta, 23:59 como límite.
- Duerme. Las dos ventanas de sueño están en el plan porque el video del domingo no se puede reemplazar.

## Fase 0 · Arranque y deploy vacío (sáb 00:00–01:30)

- [ ] Crear el repo público en GitHub y hacer el primer commit con `docs/`, `AGENTS.md`, `CLAUDE.md` y los README de carpeta (commit "docs: specs iniciales").
- [ ] `pnpm create next-app@latest` **en una carpeta temporal** (create-next-app se niega a usar una carpeta con archivos) con TypeScript, Tailwind, ESLint, App Router, `src/`, alias `@/*`. Mover el contenido al repo sin pisar nuestros `README.md` ni `AGENTS.md`.
- [ ] `pnpm dlx shadcn@latest init`. Instalar: `drizzle-orm @libsql/client @vercel/blob jose bcryptjs zod sharp motion recharts` y dev: `drizzle-kit vitest tsx @types/bcryptjs`.
- [ ] Turso: `turso db create rosinelda` en la región más cercana a Vercel; token. Vercel: importar repo, variables de entorno, crear Blob store.
- [ ] Página `/` que lee `SELECT 1` de Turso. Deploy.
- **Salida:** la URL de Vercel muestra un dato leído de Turso.

> Objetivo de sesión: "Deja el proyecto Next.js 16 desplegado en Vercel leyendo de Turso, con la estructura de `AGENTS.md` y los scripts de `package.json`. No implementes funcionalidades."

## Fase 1 · Esquema, seed mínimo y auth (sáb 01:30–05:00)

- [ ] `src/server/db/schema.ts` exacto a `docs/04-base-de-datos.md`, con `check()` e índices parciales. `drizzle-kit generate` + `migrate` contra Turso.
- [ ] `src/lib/money.ts`, `dates.ts`, `payment-rules.ts` con tests (Vitest).
- [ ] Seed mínimo: settings, 2 usuarios, categorías, insumos, 20 productos (sin imágenes todavía), recetas.
- [ ] Auth: login, cookie, `requireRole`, `proxy.ts`, layout del panel con navegación por rol.
- **Salida:** en producción, el admin y el cajero inician sesión y el cajero recibe 403 en una ruta de admin.

> Objetivo de sesión: "Implementa la Fase 1 de `docs/05-plan.md` siguiendo `04-base-de-datos.md` y `M7-roles.md`. Termina con `pnpm test` y `pnpm build` en verde y deploy."

**Dormir: sáb 05:00–11:00.**

## Fase 2 · La venta completa (sáb 11:00–17:00) — decide el filtro

- [ ] `services/checkout.ts` según `M2-M4-checkout.md`, con test de integración contra una BD libSQL en archivo local (`file:test.db`): aprobado, rechazado, sin stock, idempotencia.
- [ ] `POST /api/checkout` y `GET /api/pos/catalog`.
- [ ] POS funcional: grilla, ticket, descuento, diálogo de cobro con los 3 métodos, pantalla de éxito.
- [ ] `/panel/facturas` lista y detalle, versión imprimible.
- **Salida:** las 4 pruebas del jurado de `M2-M4-checkout.md` pasan en producción.

> Objetivo de sesión: "Implementa la Fase 2. La lógica de la venta va solo en `services/checkout.ts` con un único `client.batch(..., 'write')`. No pases a la siguiente tarea hasta que los tests de rechazo y de falta de stock demuestren que no quedan filas sueltas."

## Fase 3 · Anulación, inventario y catálogo (sáb 17:00–23:00)

- [ ] Anular factura (`M4-facturas.md`) con reversa de stock.
- [ ] Inventario: tabla, ingreso, ajuste, historial, alerta global (`M5-inventario.md`).
- [ ] Catálogo: CRUD, editor de receta, subida de imagen a Blob (`M1-catalogo.md`).
- [ ] `scripts/prepare-images.ts`: subir las 24 fotos y actualizar el seed con las URL.
- **Salida:** anular devuelve el stock exacto; un cambio de precio se ve en el POS; las fotos reales se ven en el POS.

> Objetivo de sesión: "Implementa la Fase 3 según M4, M5 y M1. Toda escritura de stock pasa por un batch con su movimiento. El cajero recibe 403 en cada escritura."

## Fase 4 · Panel, promociones y configuración (sáb 23:00–dom 02:00)

- [ ] `/panel` con todas las métricas de `M6-panel.md`, un solo batch de lectura.
- [ ] `/panel/promociones` y `/panel/configuracion` (IVA y contacto).
- [ ] Seed completo con ventas históricas generadas por `checkout()`.
- **Salida:** la verificación de consistencia de `M6-panel.md` cuadra en producción. **Los 8 módulos existen.**

**Dormir: dom 02:00–08:00.**

## Fase 5 · Sitio público y marca (dom 08:00–12:30)

- [ ] Tokens de `X-diseno-vibe-pack.md`, logo, Open Sans.
- [ ] `/` y `/menu` según `M8-sitio-publico.md`, con fotos reales.
- [ ] Interacción del Vibe Pack: menú lateral animado; si hay tiempo, animación de agregar al ticket.
- **Salida:** las 3 pruebas de `M8` pasan; el sitio se ve bien a 375 px.

## Fase 6 · Pulido de UX (dom 12:30–15:00)

- [ ] Esqueletos, estados vacíos y toasts de error en todas las pantallas.
- [ ] POS en tablet vertical y celular; atajos de teclado.
- [ ] Lighthouse móvil en `/` y `/panel/pos`; arreglar lo que baje de 90 en accesibilidad.
- [ ] Extras, solo en este orden y solo si todo lo anterior está verde: ticket con QR de demostración, gráfico de ventas por hora, sugerencia de reposición.

**15:00 · Congelamiento. Nada nuevo.**

## Fase 7 · README, prueba final y video (dom 15:00–21:00)

- [ ] README completo (ver `README.md`): stack, uso de IA, mapa Mermaid, cómo probar, credenciales, qué datos son demo.
- [ ] Recorrer en producción, en incógnito: todas las "Pruebas del jurado" de las specs y la tabla F1–F6 de `01-rubrica.md`.
- [ ] `pnpm db:seed` en producción para dejar datos limpios antes de grabar.
- [ ] Grabar el video según `06-pitch.md` (máximo 2 tomas por bloque), editar, subir como no listado, **medir la duración en YouTube**.
- [ ] Enviar el formulario. Abrir repo, URL y video en incógnito una última vez.

## Qué se recorta si vas tarde (en este orden)

1. Extras de la Fase 6.
2. Animación de agregar al ticket (el menú lateral se queda).
3. Gráfico por hora (las tarjetas y el top 5 se quedan).
4. Filtros de la lista de facturas (la lista se queda).
5. Ajustes de inventario (el ingreso se queda).

**Nunca se recorta:** ninguno de los 8 módulos, la atomicidad, el bloqueo por rol en la API, el mapa de la BD, el video entre 2:00 y 4:00.

## Commits esperados (ejemplo de historial sano)

`docs: specs iniciales` → `chore: next 16 + turso + deploy` → `feat(db): esquema y migración` → `feat(auth): login y roles` → `feat(pos): checkout atómico` → `test(money): totales e IVA` → `feat(facturas): lista, detalle e impresión` → `feat(facturas): anulación con reversa de stock` → `feat(inventario): ingreso, historial y alertas` → `feat(catalogo): CRUD e imágenes en Blob` → `feat(panel): métricas del día` → `feat(sitio): home y menú` → `feat(ui): menú lateral animado (Vibe Pack)` → `docs: README de entrega`.
