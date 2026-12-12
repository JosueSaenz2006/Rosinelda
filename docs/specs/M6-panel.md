# Spec · Panel de gestión (módulo 6)

## Propósito

Ruta `/panel` (solo admin). Muestra el estado del día con datos reales de la BD.

## Rúbrica

Filtro F3. Prueba: "Las cifras coinciden con las ventas registradas." UI/UX: gráficos claros.

## Criterios de aceptación

- [ ] Selector de periodo: Hoy (por defecto), 7 días, 30 días. "Hoy" = día calendario en America/Guayaquil.
- [ ] Tarjetas: ventas del periodo (número y total), ticket promedio, facturas anuladas (número), insumos en stock bajo (número, enlace al inventario).
- [ ] Más vendidos: top 5 por cantidad, con foto y total en dólares.
- [ ] Total por forma de pago: efectivo, tarjeta y transferencia, con monto y porcentaje (barra o dona).
- [ ] Ventas por hora del día (barras, Recharts).
- [ ] Lista de insumos con stock bajo con botón "Registrar ingreso".
- [ ] Últimas 5 facturas con estado.
- [ ] "Helado del día" (idea del anexo): el sabor más vendido de los últimos 7 días, mostrado también en el sitio público.
- [ ] Todas las cifras excluyen ventas anuladas y salen de las consultas de `docs/04-base-de-datos.md`.
- [ ] Esqueletos de carga (Suspense) por tarjeta, y estado vacío "Aún no hay ventas hoy" con botón "Ir a la caja".

## Verificación de consistencia (hacer en producción)

Suma manual de las facturas emitidas de hoy en `/panel/facturas` = total del día en el panel = suma de "Total por forma de pago". Si no coinciden, no se graba el video.

## Servicio

`src/server/services/dashboard.ts` expone `getDashboard({ from, to })` y devuelve todo en un objeto. Un solo `client.batch([...], 'read')` con todas las consultas para hacer un único viaje a Turso.
