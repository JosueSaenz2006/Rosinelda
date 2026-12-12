# 01 · Rúbrica → requisito → prueba

Fuente: *VibeThon 2026 · Bases Oficiales* (secciones 3 a 7). Esta tabla manda sobre cualquier otra prioridad.

## Fase 1 · Filtro de admisión (sí/no: cualquier fallo elimina)

| # | Requisito | Dónde se cumple | Cómo lo verificamos antes de entregar |
|---|---|---|---|
| F1 | Video de YouTube entre 2:00 y 4:00 | `docs/06-pitch.md` | Duración medida en YouTube tras subir: objetivo 3:30–3:45 |
| F2 | Repo, URL de Vercel y video accesibles | Repo público, video no listado | Abrir los tres en una ventana de incógnito |
| F3 | Los 8 módulos presentes y operativos | `docs/specs/M*.md` | Checklist "Prueba del jurado" de cada spec, en producción |
| F4 | Vibe Pack visible (identidad + interacción) | `docs/specs/X-diseno-vibe-pack.md` | Logo SVG y paleta en todas las caras; la interacción aparece en el video |
| F5 | Venta de prueba completa contra la BD: pago, factura, descuento de stock | `M2-M4-checkout.md` | Venta en producción y revisión de filas en Turso |
| F6 | Mapa de la BD en el README y en el pitch | `README.md`, `docs/04-base-de-datos.md` | Diagrama Mermaid en el README y la misma imagen en el video (1:00–1:40) |

## Fase 2 · Puntaje (100)

| Criterio | Pts | Qué miran | Qué hacemos para ganar los puntos |
|---|---|---|---|
| Funcionalidad y BD | 35 | Venta, pago, factura, inventario y panel funcionando; calidad del esquema; consistencia; estados de carga y error | Batch atómico, `CHECK (stock >= 0)`, factura `UNIQUE`, snapshots de precio, tests de dinero, toasts de error con causa (sin stock, tarjeta rechazada) |
| UI/UX y responsive | 35 | Estética, accesibilidad, celular, facilidad de uso en caja, sitio promocional, Vibe Pack | POS táctil en tablet, atajos de teclado, contraste AA verificado, fotos reales del cliente, una interacción de marca pulida |
| Pitch | 20 | Claridad, explicación técnica, demo, justificación de IA | Guion cronometrado, demo en producción, mostrar la regla de atomicidad y el rechazo de tarjeta |
| Repo y proceso | 10 | Commits progresivos, organización, README | Commits por funcionalidad desde la primera hora, specs en `docs/`, README completo |

## Los 8 módulos: prueba exacta que hará el jurado

| Módulo | Prueba de las Bases | Spec |
|---|---|---|
| 1 Catálogo | Un cambio de precio se refleja de inmediato en el punto de venta | `M1-catalogo.md` |
| 2 Punto de venta | Totales correctos al centavo | `M2-M4-checkout.md` |
| 3 Pago simulado | Un pago aprobado cierra la venta; uno rechazado no. Cada intento se guarda | `M2-M4-checkout.md` |
| 4 Facturación | No se repiten números. Anular devuelve el stock | `M2-M4-checkout.md`, `M4-facturas.md` |
| 5 Inventario | Cada venta descuenta su receta. Sin stock no se vende | `M5-inventario.md` |
| 6 Panel | Las cifras coinciden con las ventas registradas | `M6-panel.md` |
| 7 Roles | El cajero no puede editar catálogo, precios ni inventario | `M7-roles.md` |
| 8 Sitio | Un producto o promoción modificado en el panel aparece en el sitio | `M8-sitio-publico.md` |

## Obligaciones transversales de las Bases

- IVA configurable, 15 % por defecto → `settings.iva_rate_bp = 1500`, editable en `/panel/configuracion`.
- Dinero en centavos enteros.
- Pagos y facturas simulados, RUC y cédulas ficticios, sin datos reales de tarjetas ni personas.
- Script de seed con catálogo, insumos, recetas y usuarios; credenciales en el README.
- Backend como rutas de API del mismo proyecto en Vercel. Imágenes en Vercel Blob. Sin APIs externas.
- README: stack, uso de IA, mapa de la BD, instrucciones de prueba, credenciales.
- Sin plantillas comerciales completas (shadcn/ui está permitido).
