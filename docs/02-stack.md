# 02 · Stack (decidido)

Versiones verificadas en npm el 12/12/2026. Fija las mayores en `package.json`.

| Capa | Elección | Por qué esta y no otra |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, TypeScript, `src/`) | Las Bases piden un solo proyecto en Vercel con el backend como rutas de API. Next es el único framework donde eso es el camino por defecto. Server Components leen la BD sin API intermedia; Route Handlers (`app/api/*`) dan las rutas de API que el jurado espera ver. |
| BD | **Turso** + **`@libsql/client` 0.18** | Obligatorio. `client.batch(stmts, "write")` es la herramienta de atomicidad: una transacción, un viaje de red, rollback total si cualquier sentencia falla. |
| ORM | **Drizzle ORM 0.45** + drizzle-kit 0.31 | Esquema en TypeScript, migraciones SQL legibles (sirven para el mapa de la BD), soporte nativo de libSQL y `db.batch`. Prisma con Turso requiere adaptador y pesa más en frío. |
| Imágenes | **Vercel Blob** 2.9 + **sharp** 0.35 | Obligatorio. Las fotos del cliente son de 6000 px y 1–6 MB: se convierten a WebP de 1200 px antes de subir (script y ruta de subida). |
| Sesión | **jose** 6 (JWT HS256 en cookie httpOnly) + **bcryptjs** 3 | Dos roles fijos y usuarios sembrados. Auth.js o Better Auth aportan OAuth y tablas que no usamos y cuestan horas de configuración. 80 líneas propias, fáciles de explicar en el pitch. |
| Validación | **Zod** 4 | Un esquema por Route Handler; errores 422 con mensaje por campo. |
| Estilos | **Tailwind CSS 4.3** (`@theme` con los 7 colores) + **shadcn/ui** | Permitido explícitamente por las Bases. Componentes accesibles (diálogos, tablas, toasts) sin escribirlos desde cero. |
| Animación | **motion** 15 (ex Framer Motion) | Para la interacción del Vibe Pack y microtransiciones del POS. Solo en componentes cliente que la necesiten. |
| Gráficos | **Recharts** 3 | Ventas por hora y por producto en el panel. |
| Fuente | Open Sans con `next/font/google` | La Guía visual la indica como respaldo de Myriad Pro (licencia comercial). `next/font` la empaqueta en el build: no hay llamada externa en runtime. |
| Tests | **Vitest** 5 | Solo lógica pura y servicios críticos: dinero, IVA, regla de tarjeta, consumo de recetas. No E2E: no hay tiempo. |
| Gestor | pnpm 10, Node 22 | — |

## Decisiones de arquitectura que salen de aquí

- **Mutaciones por Route Handlers en `/api/*`**, no por Server Actions. Las Bases hablan de "rutas de API" y en el pitch se puede mostrar un `curl` del cajero recibiendo 403 al editar un precio. Las lecturas van directo a servicios desde Server Components.
- **Un solo proyecto, no monorepo.** Turborepo con paquetes separados solo agrega configuración; no da puntos.
- **Región:** crea la BD de Turso en la misma región que las funciones de Vercel (por ejemplo `aws-us-east-1` con `iad1`). Cada viaje transcontinental suma 100–150 ms al checkout.

## Variables de entorno (`.env.example`)

```
TURSO_DATABASE_URL=libsql://<db>-<org>.turso.io
TURSO_AUTH_TOKEN=
BLOB_READ_WRITE_TOKEN=
SESSION_SECRET=            # 32+ caracteres aleatorios: openssl rand -base64 32
```

## Dependencias descartadas

- Auth.js / Better Auth: ver arriba.
- tRPC: no aporta frente a Route Handlers + Zod en un proyecto de 48 h.
- Plantillas de dashboard comerciales: prohibidas por la regla 4.
