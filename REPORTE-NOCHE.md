# Reporte nocturno · La Rosinelda · 12/12/2026
Solo en Windows con file:local.db. No se hizo push ni se modificaron producción, cuentas o el esquema de la BD.
## Cambios
- pos.tsx, charge-dialog.tsx y shell.tsx mantienen visibles búsqueda, nombres y cobro. Nueva venta limpia los filtros y la bola permanece en pantalla.
- dialog.tsx, field.tsx y globals.css mejoran foco, teclado, controles táctiles y movimiento reducido. Menú y ticket devuelven el foco al cerrar.
- Las páginas de panel, inventario y facturas adaptan tablas y acciones a móvil. imprimir/page.tsx fija el papel de 80 mm.
- public-site.ts, product-card.tsx y la portada usan fotos activas y distinguen datos demo. revalidate.ts corrige el precio antiguo en la primera recarga.
- api/auth/logout/route.ts conserva el dominio. next.config.ts evita que el indicador de desarrollo tape la salida.
- panel/error.tsx, supply-actions.tsx y las vistas de caja, inventario y facturas explican errores y ofrecen acciones de recuperación.
- README.md documenta la protección del seed. GUION-VIDEO.md reparte 220 segundos en 14 tramos. La locución no se ha grabado.
## Verificación final
- pnpm typecheck, pnpm lint, pnpm test y pnpm build terminaron con código 0. Sin avisos de lint, 59/59 pruebas y 15/15 páginas estáticas.
- Chromium sobre pnpm start a 375, 768, 1024 y 1440 px. 36 vistas sin desbordes de página ni imágenes rotas. 60 PNG y un PDF en evidencias-locales/ (ignorado).
- Se recorrieron los 12 pasos con ambos roles. Se verificaron 0002 con intento persistido, 4242, efectivo, transferencia, SIN_STOCK, 403, anulación y actualización inmediata de precios.
- La prueba de foto devolvió HTTP 500, «Falta BLOB_READ_WRITE_TOKEN para subir imágenes». Queda pendiente probar Blob con el servicio real.
- PDF de una página de 80,09 mm. Pruebas de teclado y movimiento reducido correctas. Al finalizar se restauró la semilla local y se detuvieron los servidores.
## Commits locales en orden
- 6a1bbfb chore: organiza la estructura y configura Next.js, TypeScript y pnpm
- 22d9f0c feat(db): define el esquema de Turso y aplica la migración inicial
- 479001e feat(ventas): valida cobros, stock y anulaciones con pruebas de integración
- 312f22f feat(api): protege las rutas por rol y limita el reinicio de datos demo
- 5cc26d6 feat(caja): monta el acceso del personal, el ticket y los pagos simulados
- 326cdc4 feat(facturas): consulta, imprime y anula comprobantes
- 99aa98c feat(inventario): registra ingresos, ajustes y movimientos por insumo
- 8dcad52 feat(panel): integra métricas, catálogo, promociones y configuración
- b81c149 feat(sitio): presenta el menú, las promociones y la identidad de La Rosinelda
- 59afc00 fix(sitio): actualiza la portada y el menú al guardar y conserva el dominio al salir
- ade5c13 fix(panel): adapta la caja y las tablas a cada pantalla e imprime a 80 mm
- fe06ba0 fix(accesibilidad): conserva el foco, los atajos y el movimiento reducido
- f22ef65 fix(ventas): explica rechazos, faltantes y búsquedas sin resultados
- 4ee5c36 docs: actualiza la guía de pruebas y el aviso de reinicio de datos
- 5eba3e4 docs: guía la demostración del jurado en tres minutos y cuarenta segundos
## Pendiente
Consulta PENDIENTES-JOSUE.md para GitHub, Turso, Vercel, Blob, validación pública, video y entrega. Ambos informes quedan locales sin commit.
