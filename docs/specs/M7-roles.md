# Spec · Acceso por rol (módulo 7)

## Propósito

Inicio de sesión con dos roles. Admin: todo. Cajero: vender y consultar.

## Rúbrica

Filtro F3. Prueba: "El cajero no puede editar catálogo, precios ni inventario." El jurado puede probarlo llamando a la API directamente.

## Matriz de permisos

| Acción | Admin | Cajero |
|---|---|---|
| Vender (POS, checkout) | ✓ | ✓ |
| Ver e imprimir facturas | ✓ | ✓ |
| Anular factura | ✓ | ✗ |
| Ver inventario | ✓ | ✓ (solo lectura) |
| Ingreso, ajuste, editar insumo, editar receta | ✓ | ✗ |
| Crear/editar producto, precio, imagen | ✓ | ✗ |
| Promociones, configuración (IVA, contacto) | ✓ | ✗ |
| Panel de gestión | ✓ | ✗ |

## Criterios de aceptación

- [ ] `/login`: correo y contraseña, mensaje genérico "Correo o contraseña incorrectos", bloqueo del botón mientras envía. Logo y colores de marca.
- [ ] Sesión: cookie `rs_session` httpOnly, `secure`, `sameSite=lax`, JWT HS256 firmado con `SESSION_SECRET`, expira en 12 h. Payload `{ sub, role, name }`.
- [ ] `src/server/auth/require-role.ts`: `requireRole(roles)` lee la cookie, verifica el JWT, **relee el usuario en la BD** (si fue desactivado, 401) y lanza `ApiError(403)` si el rol no está permitido. Se llama en todos los Route Handlers de escritura y en cada `page.tsx` del panel.
- [ ] `src/proxy.ts`: si no hay cookie en `/panel/*`, redirige a `/login?next=…`. No decide permisos.
- [ ] Navegación del panel según rol: el cajero no ve los enlaces de admin; si entra por URL a una página de admin, ve una página 403 con botón "Volver a la caja".
- [ ] Barra superior con nombre, rol (insignia) y cerrar sesión.
- [ ] Contraseñas con `bcryptjs` (costo 10). Nada de contraseñas en logs.

## Prueba del jurado (y momento del pitch)

```bash
# con la cookie del cajero
curl -X PATCH https://<app>.vercel.app/api/products/<id> \
  -H 'Content-Type: application/json' -b 'rs_session=<token-cajero>' \
  -d '{"priceCents": 1}'
# → 403 {"error":{"code":"PROHIBIDO",...}}
```

## Credenciales de demostración

Sembradas por `scripts/seed.ts` y publicadas en el README (son ficticias):

- `admin@rosinelda.demo` / `Admin2026!`
- `cajero@rosinelda.demo` / `Cajero2026!`
