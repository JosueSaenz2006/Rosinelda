# src/app/ · Rutas

Mapa completo y roles en `docs/03-arquitectura.md`. Estructura esperada:

```
app/
  layout.tsx                 fuente Open Sans, lang="es", metadatos
  globals.css                tokens @theme (docs/specs/X-diseno-vibe-pack.md)
  (public)/                  sin login · M8
    layout.tsx               header con logo, footer con contacto desde settings
    page.tsx                 /
    menu/page.tsx            /menu
  login/page.tsx             M7
  panel/                     requiere sesión · cada page.tsx llama requireRole()
    layout.tsx               menú lateral animado (Vibe Pack), alerta de stock bajo
    error.tsx                aviso de error de carga con reintento sin repetir un pago
    page.tsx                 dashboard · admin · M6
    pos/page.tsx             cajero, admin · M2–M4
    facturas/page.tsx, [id]/page.tsx, [id]/imprimir/page.tsx   M4
    catalogo/page.tsx        admin · M1
    inventario/page.tsx      admin edita, cajero lee · M5
    promociones/page.tsx     admin · M8
    configuracion/page.tsx   admin · IVA y contacto
    forbidden.tsx o 403      página "Solo administrador" con botón a la caja
  api/                       Route Handlers: Zod → requireRole → servicio → JSON
    auth/login/route.ts, auth/logout/route.ts
    pos/catalog/route.ts
    checkout/route.ts
    invoices/[id]/void/route.ts
    products/route.ts, products/[id]/route.ts, products/[id]/image/route.ts, products/[id]/recipe/route.ts
    supplies/route.ts, supplies/[id]/route.ts, supplies/[id]/entries/route.ts
    promotions/route.ts, promotions/[id]/route.ts
    settings/route.ts
```

Reglas:
- Un Route Handler no tiene más de ~30 líneas: valida, autoriza, llama al servicio y traduce errores con `toErrorResponse()`.
- Las páginas leen con servicios de `src/server/services`, nunca con SQL inline.
- Componentes cliente solo donde hay interacción (POS, formularios, menú animado).
