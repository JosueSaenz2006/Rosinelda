# Spec · Datos de demostración (seed)

Las Bases exigen un script que cargue catálogo, insumos, recetas y usuarios. La carpeta del cliente **no trae precios, sabores, insumos, recetas, horarios ni contacto**. Todo lo marcado DEMO lo inventamos y así se declara en el README y en el sitio.

## Qué es real y qué es demo

| Dato | Origen |
|---|---|
| Nombre, "desde 1988", "heladería · frutería · cafetería" | Logo SVG del cliente |
| "El placer de saborear", "100 % natural" | Portada de redes del cliente |
| Nombres de los 20 productos con foto | Carpetas de "FOTOS DE PRODUCTO" |
| Colores y fuente | Guía visual |
| Precios, sabores, conos, toppings, insumos, recetas, stock, promociones, contacto, horario, clientes, ventas históricas | **DEMO** |

## Productos (precio sin IVA, DEMO)

| Categoría | Producto | Precio | Foto |
|---|---|---|---|
| Copas | Copa Rosinelda | 4.50 | 01 copa rosinelda |
| Copas | Copa tropical | 4.00 | 02 copa tropical |
| Copas | Copa amor | 4.00 | 03 copa amor |
| Copas | Copa mix | 3.75 | 04 copa mix |
| Copas | Copa payaso (infantil) | 3.00 | 05 copa payaso |
| Copas | Banana split | 4.25 | 06 banana split |
| Copas | Copa frisky | 3.75 | 10 copa frisky |
| Frutas con crema | Fresas con crema | 3.25 | 07 fresas con crema |
| Frutas con crema | Duraznos con crema | 3.25 | 08 duraznos con crema |
| Frutas con crema | Ensalada de frutas | 3.50 | 09 ensalada de frutas |
| Granizados y frozen | Frozen de sabores | 3.00 | 11 frozen de sabores |
| Granizados y frozen | Granizado de sabores | 2.25 | 12 granizados de sabores |
| Granizados y frozen | Granizado natural | 2.50 | 13 granizado natural |
| Sabores | Helado de palo | 1.25 | 14 helados de palo |
| Comida | Sánduche | 3.00 | 15 sanduches |
| Comida | Crepe | 3.75 | 16 crepes |
| Comida | Waffle | 3.75 | 17 waffles |
| Comida | Desayuno | 4.50 | 18 desayuno |
| Cafetería | Affogato | 2.75 | 19 afogato |
| Cafetería | Latte frío | 2.50 | 20 late frio |
| Sabores | Bola de vainilla / chocolate / fresa / mora / coco / maracuyá | 1.00 c/u | sin foto (ilustración o color) |
| Conos y vasos | Cono de galleta | 0.35 | sin foto |
| Conos y vasos | Vaso | 0.20 | sin foto |
| Toppings | Chispas de chocolate / Salsa de chocolate / Crema chantilly / Grageas | 0.35 c/u | sin foto |

Un helado en cono se vende como: Cono + Bola(s) + Topping(s). Eso cumple "sabores, conos, toppings" de las Bases y permite el constructor de helado opcional más adelante sin cambiar el esquema.

## Insumos (DEMO, ~24)

Base de helado por sabor (6, en g), conos (unidad), vasos (unidad), copas desechables (unidad), crema chantilly (g), salsa de chocolate (ml), chispas (g), grageas (g), fresas (g), duraznos en almíbar (g), banano (unidad), frutas mixtas (g), pulpa de fruta (ml), hielo (g), leche (ml), café espresso (ml), pan (unidad), jamón (g), queso (g), mezcla de crepe (g), mezcla de waffle (g), huevos (unidad).

Stock inicial pensado para que la demo tenga 2 o 3 insumos ya en stock bajo (para que la alerta se vea en el video) y uno casi agotado (para demostrar el bloqueo).

## Recetas (ejemplos; todas las demás siguen el mismo criterio)

- Bola de mora: 80 g base mora.
- Banana split: 1 banano, 80 g vainilla, 80 g chocolate, 80 g fresa, 30 g chantilly, 20 ml salsa de chocolate, 1 copa desechable.
- Fresas con crema: 150 g fresas, 60 g chantilly, 1 vaso.
- Latte frío: 60 ml espresso, 200 ml leche, 100 g hielo, 1 vaso.

Todo producto activo debe tener receta (regla de `M1-catalogo.md`).

## Usuarios

Ver `M7-roles.md`.

## Promociones (DEMO)

- "Martes de banana split": 15 % en Banana split, vigente todo el mes.
- "Combo café y waffle": informativa, sin descuento.
- "Helado del día": no es una promoción guardada; se calcula (ver `M6-panel.md`).

## Ventas históricas

El seed genera ~120 ventas de los últimos 14 días **llamando al mismo servicio de checkout** (con fechas inyectadas), mezclando métodos de pago, 5 tarjetas rechazadas y 2 facturas anuladas. Así el panel tiene gráficos desde el primer minuto y los datos son consistentes por construcción. Prohibido insertar ventas directo en las tablas.

## `scripts/seed.ts`

1. Exige `TURSO_DATABASE_URL` antes de conectar. Solo permite el borrado automático en archivos locales fuera de producción. En una base remota o entorno de producción exige `--allow-production-reset`. Tras la verificación borra las tablas y recrea el esquema.
2. Inserta settings (`iva_rate_bp = 1500`, textos, `demo_notice = 1`), usuarios, categorías, insumos (con ingreso inicial como movimiento), productos con `image_url` del mapa generado por `prepare-images.ts`, recetas y promociones.
3. Genera ventas históricas con `checkout()`.
4. Imprime un resumen sin URL, tokens ni contraseñas.

- [x] El seed bloquea el borrado remoto o en producción sin autorización explícita. Prueba en `tests/seed-guard.test.ts`.
