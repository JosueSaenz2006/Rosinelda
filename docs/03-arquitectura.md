# 03 · Arquitectura

## Capas

```
Navegador ──► src/proxy.ts (solo redirige /panel/* sin sesión a /login)
   │
   ├─ Páginas (Server Components) ──► src/server/services/* ──► src/server/db (Drizzle/libSQL) ──► Turso
   │                                        ▲
   └─ fetch() desde componentes cliente ──► src/app/api/*/route.ts
                                            (Zod + requireRole + servicio)
                                            
src/lib/*  funciones puras (dinero, IVA, tarjeta de prueba, fechas) usadas por servicios y UI
Vercel Blob  imágenes de productos y promociones (URL pública guardada en la BD)
```

Regla: **la lógica de negocio solo vive en `src/server/services`**. Route Handlers validan, autorizan y delegan. Componentes no hablan con la BD.

## Mapa de rutas

| Ruta | Tipo | Rol | Spec |
|---|---|---|---|
| `/` | página | público | M8 |
| `/menu` | página | público | M8 |
| `/login` | página | público | M7 |
| `/panel` | página (dashboard) | admin | M6 |
| `/panel/pos` | página | cajero, admin | M2–M4 |
| `/panel/facturas`, `/panel/facturas/[id]` | página | cajero, admin | M4 |
| `/panel/facturas/[id]/imprimir` | página (CSS de impresión) | cajero, admin | M4 |
| `/panel/catalogo` | página | admin | M1 |
| `/panel/inventario` | página | admin edita; cajero solo lee | M5 |
| `/panel/promociones` | página | admin | M8 |
| `/panel/configuracion` | página (IVA, contacto) | admin | M2, M8 |
| `POST /api/auth/login`, `POST /api/auth/logout` | API | — | M7 |
| `GET /api/pos/catalog` | API | cajero, admin | M1, M2 |
| `POST /api/checkout` | API | cajero, admin | M2–M4 |
| `POST /api/invoices/[id]/void` | API | admin | M4 |
| `POST /api/products`, `PATCH /api/products/[id]` | API | admin | M1 |
| `POST /api/products/[id]/image` | API (multipart) | admin | M1 |
| `PUT /api/products/[id]/recipe` | API | admin | M5 |
| `POST /api/supplies`, `PATCH /api/supplies/[id]` | API | admin | M5 |
| `POST /api/supplies/[id]/entries` | API (ingreso) | admin | M5 |
| `POST /api/promotions`, `PATCH /api/promotions/[id]` | API | admin | M8 |
| `PATCH /api/settings` | API | admin | M2, M8 |

Cajero al iniciar sesión → `/panel/pos`. Admin → `/panel`.

## Formato de errores (todas las rutas de API)

```json
{ "error": { "code": "SIN_STOCK", "message": "No alcanza Helado de mora: faltan 120 g", "details": { } } }
```

| HTTP | Códigos | Cuándo |
|---|---|---|
| 401 | `NO_AUTENTICADO` | Sin sesión o sesión vencida |
| 403 | `PROHIBIDO` | Rol sin permiso |
| 404 | `NO_ENCONTRADO` | — |
| 409 | `SIN_STOCK`, `PRODUCTO_INACTIVO`, `YA_ANULADA`, `REFERENCIA_DUPLICADA` | Conflicto con el estado de la BD |
| 402 | `PAGO_RECHAZADO` | Tarjeta rechazada, efectivo insuficiente |
| 422 | `VALIDACION` | Zod; `details` trae errores por campo |
| 500 | `ERROR_INTERNO` | Nunca expongas el stack |

La UI traduce cada código a un toast en español con la acción siguiente ("Cambia el método de pago", "Repón el insumo en Inventario").

## Imágenes

- Subida desde el panel: el navegador reduce la imagen con `<canvas>` a 1600 px antes de enviar (el body de una función de Vercel admite 4,5 MB). El servidor la pasa por `sharp` a WebP 1200 px calidad 78 y la sube con `put()` de `@vercel/blob` con `addRandomSuffix`. Se guardan `image_url` y `image_pathname`; al reemplazar, se borra la anterior con `del()`.
- Fotos del cliente: `scripts/prepare-images.ts` hace lo mismo en lote antes del seed.
- `next.config.ts`: `images.remotePatterns` para `*.public.blob.vercel-storage.com`.

## Tiempo y zona horaria

- Todas las fechas se guardan como `integer` en milisegundos UTC.
- "Hoy" para el panel es el día en America/Guayaquil (UTC−5 fijo, sin horario de verano). Helpers en `src/lib/dates.ts`. No uses `new Date().toDateString()` en el servidor: Vercel corre en UTC.

## Rendimiento

- Páginas públicas: `revalidate` corto (60 s) más `revalidatePath('/')` y `revalidatePath('/menu')` al guardar producto o promoción, para que el cambio se vea al instante (prueba del módulo 8).
- Panel y POS: dinámicos (`cache: 'no-store'`).
