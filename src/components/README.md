# src/components/

| Carpeta | Contenido |
|---|---|
| `ui/` | Componentes de shadcn/ui generados por la CLI. No se editan a mano salvo tokens |
| `brand/` | `Logo` (SVG inline o `next/image` de `public/brand`), `FruitDecor`, `PriceTag` (muestra con IVA) |
| `panel/` | `Sidebar` animado (interacción del Vibe Pack), `Topbar`, `LowStockBanner`, `RoleBadge`, `StatCard` |
| `pos/` | `ProductGrid`, `ProductCard`, `Ticket`, `CheckoutDialog` (efectivo, tarjeta, transferencia), `SaleSuccess` |
| `public/` | `Hero`, `FeaturedProducts`, `PromotionsStrip`, `MenuGrid`, `ContactSection`, `DemoNotice` |
| `shared/` | `EmptyState`, `ErrorState`, `Skeletons`, `ConfirmDialog` |

Toda pantalla usa `EmptyState`, `ErrorState` y esqueletos: los estados de carga y error cuentan en la rúbrica de Funcionalidad. Reglas visuales en `docs/specs/X-diseno-vibe-pack.md`.
