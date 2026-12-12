# AGENTS.md · La Rosinelda (VIBETHON 2026)

Instrucciones para cualquier agente de código (Claude Code, Codex, Antigravity). `CLAUDE.md` solo importa este archivo. Léelo completo antes de tocar código.

## Qué estamos construyendo

Una sola aplicación web, responsiva, para La Rosinelda (heladería · frutería · cafetería de Ibarra, desde 1988) con tres caras:

| Cara | Ruta base | Quién |
|---|---|---|
| Sitio promocional | `/`, `/menu` | Público, sin login |
| Caja | `/panel/pos`, `/panel/facturas`, `/panel/inventario` (solo lectura) | Cajero y admin |
| Administración | `/panel`, `/panel/catalogo`, `/panel/inventario`, `/panel/promociones`, `/panel/configuracion` | Solo admin |

La fuente de verdad del reto son las Bases oficiales. Todo el mapeo rúbrica → requisito → prueba está en `docs/01-rubrica.md`. Si una tarea no se puede trazar a esa tabla, no es prioridad.

## Reglas que no se negocian

1. **Todo contra Turso.** Nada de arrays de productos en el código, ni pantallas simuladas. Si la UI muestra un dato, salió de la BD.
2. **Dinero en centavos enteros** (`*_cents`, tipo `integer`). Nunca `float`. Toda aritmética de totales vive en `src/lib/money.ts` y tiene tests.
3. **La venta es atómica.** Venta, líneas, pago aprobado, factura y movimientos de inventario se escriben en un solo `client.batch([...], "write")`. Ver `docs/specs/M2-M4-checkout.md`. No escribas esa lógica en otro lugar.
4. **Los intentos de pago rechazados se guardan fuera del batch**, para que sobrevivan al rollback.
5. **El servidor recalcula todo.** Precios, IVA, descuentos y stock se leen de la BD en el checkout. Lo que manda el cliente son IDs y cantidades.
6. **Roles en el backend.** Cada Route Handler y cada página del panel llama a `requireRole()` de `src/server/auth`. Esconder botones no cuenta.
7. **Sin APIs externas en runtime.** Fuentes con `next/font` (se empaquetan en el build), íconos como componentes, nada de CDNs.
8. **Secretos solo en variables de entorno.** `.env.local` nunca se sube. `.env.example` sí.
9. **Datos inventados se declaran.** Precios, sabores, insumos, recetas, horarios y contacto no vienen en la carpeta del cliente: son semilla de demostración y así lo dicen el README y la sección de contacto.
10. **No subas `MyriadPro-Bold.otf` al repo** (fuente comercial). Usa Open Sans, como indica la Guía visual.

## Stack

Next.js 16 (App Router, TypeScript estricto, `src/`), Drizzle ORM + `@libsql/client` sobre Turso, Vercel Blob, Tailwind CSS 4 con tokens de marca, shadcn/ui, Zod, `jose` + `bcryptjs` para sesión, `sharp` para imágenes, Recharts para gráficos, Vitest para la lógica pura. Gestor: pnpm. Justificación en `docs/02-stack.md`.

Next 16 usa `src/proxy.ts` (antes `middleware.ts`). El proxy solo redirige al login; la autorización real está en el servidor.

## Mapa del repo

```
AGENTS.md            este archivo (reglas para agentes)
CLAUDE.md            importa AGENTS.md
README.md            README de entrega (stack, IA, mapa BD, pruebas, credenciales)
docs/                decisiones, rúbrica, BD, plan, pitch, specs por módulo
src/app/             rutas (público, login, panel, api) · ver src/app/README.md
src/server/db/       esquema Drizzle, cliente, migraciones
src/server/services/ reglas de negocio (checkout, anulación, inventario, dashboard)
src/server/auth/     sesión, hash, requireRole
src/lib/             funciones puras: dinero, IVA, regla de tarjeta, fechas Ecuador
src/components/      UI: ui/ (shadcn), brand/, pos/, public/
scripts/             seed y preparación de imágenes
tests/               Vitest
public/brand/        logo SVG
```

Cada carpeta tiene un `README.md` con su propósito, los archivos que debe contener y su contrato. Léelo antes de crear archivos en esa carpeta y actualízalo si cambias el contrato.

## Comandos

```bash
pnpm dev                 # desarrollo
pnpm build && pnpm start # verificar build de producción
pnpm lint
pnpm typecheck           # tsc --noEmit
pnpm test                # vitest run
pnpm db:generate         # drizzle-kit generate
pnpm db:migrate          # drizzle-kit migrate (contra TURSO_DATABASE_URL)
pnpm db:seed             # tsx scripts/seed.ts  (borra y recarga datos demo)
pnpm images:prepare      # tsx scripts/prepare-images.ts <carpeta-fotos>
```

## Cómo trabajar

- Construye en el orden de `docs/05-plan.md`. No empieces una fase sin cerrar el criterio de salida de la anterior.
- Una fase = un objetivo de sesión. Antes de terminar: `pnpm typecheck && pnpm test && pnpm build` en verde.
- Commits pequeños y frecuentes en español con prefijo: `feat(pos): …`, `fix(inventario): …`, `docs: …`. Un commit por funcionalidad. El historial cuenta 10 puntos y un solo commit final puede descalificar.
- Despliega a Vercel al cerrar cada fase y prueba en la URL de producción, no solo en local.
- Si una spec no alcanza para decidir, elige lo más simple que cumpla la rúbrica, escríbelo en la spec y sigue. No pares a preguntar por detalles de estilo.
- No agregues dependencias fuera de las del stack sin anotarlas en `docs/02-stack.md` con el motivo.

## Definición de terminado (cualquier tarea)

- Funciona en la URL de producción contra Turso.
- Tiene estado de carga, estado vacío y mensaje de error legible.
- Se ve bien a 375 px y a 1440 px.
- Si toca dinero o stock, tiene test en `tests/`.
- El criterio de aceptación de su spec está marcado como cumplido.
