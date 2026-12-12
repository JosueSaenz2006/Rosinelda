# scripts/

| Archivo | Uso | Spec |
|---|---|---|
| `prepare-images.ts` | `pnpm images:prepare <carpeta-con-fotos>`: recorre las 20 carpetas de producto, convierte cada JPG a WebP 1200 px (sharp), lo sube a Blob y escribe `scripts/image-map.json` (`slug → { url, pathname }`). Omite los archivos `._*` de macOS | X-datos-demo |
| `seed.ts` | `pnpm db:seed` borra y recarga las tablas con datos demo. Genera ventas históricas con `checkout()`. Las cuentas están en el README principal. | X-datos-demo |
| `seed-guard.ts` | Valida `TURSO_DATABASE_URL` antes de conectar. Para borrar todos los datos en una base remota o en producción hay que indicar `pnpm db:seed --allow-production-reset`. | X-datos-demo |
| `image-map.json` | Generado. Se sube al repo (solo contiene URL públicas) | — |

Las fotos originales (6000 px) no se suben al repo. Se descargan del Drive del cliente a una carpeta local fuera del repo.
