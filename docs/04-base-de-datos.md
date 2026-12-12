# 04 · Base de datos

SQLite/libSQL en Turso. Este documento es la fuente para `src/server/db/schema.ts` y para el mapa de la BD del README y del pitch.

## Convenciones

- IDs `text` generados en la app con `crypto.randomUUID()`. Así el checkout conoce todos los IDs antes del batch y no depende de `RETURNING`.
- Dinero: `integer` en centavos, nombre `*_cents`.
- IVA: `integer` en puntos básicos (`1500` = 15 %).
- Cantidades de insumo: `integer` en la unidad base del insumo (`g`, `ml` o `unidad`).
- Fechas: `integer` milisegundos UTC, nombre `*_at`.
- Booleanos: `integer` 0/1.
- Activa `PRAGMA foreign_keys = ON` al abrir la conexión.

## Diagrama (pegar tal cual en el README)

```mermaid
erDiagram
  users ||--o{ sales : registra
  users ||--o{ inventory_movements : registra
  categories ||--o{ products : agrupa
  products ||--o{ recipe_items : "receta"
  supplies ||--o{ recipe_items : "se usa en"
  supplies ||--o{ inventory_movements : "historial"
  sales ||--|{ sale_items : contiene
  products ||--o{ sale_items : "vendido como"
  sales ||--o{ payment_attempts : "intentos"
  sales ||--|| invoices : "factura"
  sales ||--o{ inventory_movements : "descuenta"
  promotions }o--o| products : "aplica a"
  sales }o--o| promotions : "usa"
```

## Tablas

```sql
CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','cajero')),
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL
);

-- Clave/valor: iva_rate_bp, business_name, tagline, about, address, phone, whatsapp,
-- instagram, facebook, opening_hours, demo_notice
CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE categories (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  slug       TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id             TEXT PRIMARY KEY,
  category_id    TEXT NOT NULL REFERENCES categories(id),
  name           TEXT NOT NULL,
  slug           TEXT NOT NULL UNIQUE,
  description    TEXT,
  price_cents    INTEGER NOT NULL CHECK (price_cents >= 0),   -- precio SIN IVA
  image_url      TEXT,
  image_pathname TEXT,                                        -- para del() en Blob
  active         INTEGER NOT NULL DEFAULT 1,
  featured       INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX products_category_idx ON products(category_id, active);

CREATE TABLE supplies (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  unit       TEXT NOT NULL CHECK (unit IN ('g','ml','unidad')),
  stock      INTEGER NOT NULL CHECK (stock >= 0),             -- guardián final contra sobreventa
  min_stock  INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  active     INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);

CREATE TABLE recipe_items (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supply_id  TEXT NOT NULL REFERENCES supplies(id),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),           -- por 1 unidad de producto
  PRIMARY KEY (product_id, supply_id)
);

CREATE TABLE promotions (
  id               TEXT PRIMARY KEY,
  title            TEXT NOT NULL,
  description      TEXT,
  image_url        TEXT,
  image_pathname   TEXT,
  discount_percent INTEGER CHECK (discount_percent BETWEEN 1 AND 100),  -- NULL = solo informativa
  product_id       TEXT REFERENCES products(id),               -- NULL = aplica al pedido
  starts_at        INTEGER,
  ends_at          INTEGER,
  active           INTEGER NOT NULL DEFAULT 1,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);

CREATE TABLE sales (
  id              TEXT PRIMARY KEY,
  checkout_id     TEXT NOT NULL UNIQUE,                         -- idempotencia (doble clic, reintento)
  user_id         TEXT NOT NULL REFERENCES users(id),
  status          TEXT NOT NULL CHECK (status IN ('completada','anulada')),
  subtotal_cents  INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  discount_cents  INTEGER NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  taxable_cents   INTEGER NOT NULL CHECK (taxable_cents >= 0),
  iva_rate_bp     INTEGER NOT NULL,                             -- snapshot del IVA usado
  iva_cents       INTEGER NOT NULL CHECK (iva_cents >= 0),
  total_cents     INTEGER NOT NULL CHECK (total_cents >= 0),
  promotion_id    TEXT REFERENCES promotions(id),
  discount_reason TEXT,
  created_at      INTEGER NOT NULL,
  CHECK (taxable_cents = subtotal_cents - discount_cents),
  CHECK (total_cents = taxable_cents + iva_cents)
);
CREATE INDEX sales_created_idx ON sales(created_at, status);

CREATE TABLE sale_items (
  id               TEXT PRIMARY KEY,
  sale_id          TEXT NOT NULL REFERENCES sales(id),
  product_id       TEXT NOT NULL REFERENCES products(id),
  product_name     TEXT NOT NULL,                               -- snapshot
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0), -- snapshot
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents INTEGER NOT NULL,
  CHECK (line_total_cents = unit_price_cents * quantity)
);
CREATE INDEX sale_items_sale_idx ON sale_items(sale_id);
CREATE INDEX sale_items_product_idx ON sale_items(product_id);

CREATE TABLE payment_attempts (
  id                  TEXT PRIMARY KEY,
  checkout_id         TEXT NOT NULL,                            -- agrupa intentos de un mismo cobro
  sale_id             TEXT REFERENCES sales(id),                -- solo el aprobado lo tiene
  user_id             TEXT NOT NULL REFERENCES users(id),
  method              TEXT NOT NULL CHECK (method IN ('efectivo','tarjeta','transferencia')),
  status              TEXT NOT NULL CHECK (status IN ('aprobado','rechazado','error')),
  amount_cents        INTEGER NOT NULL,
  cash_received_cents INTEGER,
  change_cents        INTEGER,
  card_last4          TEXT,                                     -- solo tarjetas de prueba
  transfer_reference  TEXT,
  reason              TEXT,                                     -- "Tarjeta de prueba rechazada", "Sin stock: …"
  created_at          INTEGER NOT NULL,
  CHECK (status <> 'aprobado' OR sale_id IS NOT NULL)
);
CREATE INDEX payment_attempts_checkout_idx ON payment_attempts(checkout_id);
CREATE INDEX payment_attempts_created_idx ON payment_attempts(created_at, method, status);
CREATE UNIQUE INDEX payment_one_approved_per_sale ON payment_attempts(sale_id) WHERE status = 'aprobado';
CREATE UNIQUE INDEX payment_transfer_ref_unique ON payment_attempts(transfer_reference)
  WHERE method = 'transferencia' AND status = 'aprobado';

CREATE TABLE invoices (
  id                 TEXT PRIMARY KEY,
  number             INTEGER NOT NULL UNIQUE,                   -- secuencial, nunca se reutiliza
  sale_id            TEXT NOT NULL UNIQUE REFERENCES sales(id),
  customer_name      TEXT NOT NULL DEFAULT 'Consumidor final',
  customer_id_number TEXT NOT NULL DEFAULT '9999999999999',     -- cédula/RUC ficticio
  customer_email     TEXT,
  customer_address   TEXT,
  subtotal_cents     INTEGER NOT NULL,
  discount_cents     INTEGER NOT NULL,
  iva_rate_bp        INTEGER NOT NULL,
  iva_cents          INTEGER NOT NULL,
  total_cents        INTEGER NOT NULL,
  payment_method     TEXT NOT NULL,
  status             TEXT NOT NULL CHECK (status IN ('emitida','anulada')),
  void_reason        TEXT,
  voided_by          TEXT REFERENCES users(id),
  voided_at          INTEGER,
  issued_at          INTEGER NOT NULL,
  CHECK (status = 'emitida' OR (void_reason IS NOT NULL AND voided_at IS NOT NULL))
);
CREATE INDEX invoices_issued_idx ON invoices(issued_at);

CREATE TABLE inventory_movements (
  id          TEXT PRIMARY KEY,
  supply_id   TEXT NOT NULL REFERENCES supplies(id),
  type        TEXT NOT NULL CHECK (type IN ('ingreso','venta','anulacion','ajuste')),
  quantity    INTEGER NOT NULL CHECK (quantity <> 0),            -- con signo: venta < 0
  stock_after INTEGER NOT NULL,
  sale_id     TEXT REFERENCES sales(id),
  user_id     TEXT NOT NULL REFERENCES users(id),
  note        TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX inventory_movements_supply_idx ON inventory_movements(supply_id, created_at);
CREATE INDEX inventory_movements_sale_idx ON inventory_movements(sale_id);
```

Número de factura visible: `001-001-` + `number` con 9 dígitos (`001-001-000000042`), formato de comprobante ecuatoriano, solo de presentación.

## Por qué así (lo que se dice en el pitch, 1:00–1:40)

1. **Snapshots en `sale_items` y `sales`**: cambiar un precio o el IVA no altera ventas pasadas.
2. **Recetas como tabla puente** producto ↔ insumo con cantidad: un banana split descuenta banano, tres bolas, crema y salsa.
3. **El inventario es un libro mayor**: `supplies.stock` es el saldo; `inventory_movements` es el historial con `stock_after`. Anular no borra: agrega movimientos `anulacion`.
4. **La BD se defiende sola**: `CHECK (stock >= 0)`, `UNIQUE(number)`, `UNIQUE(checkout_id)`, un solo pago aprobado por venta, totales que cuadran por `CHECK`.
5. **Intentos de pago separados de la venta**: el rechazado se guarda aunque la venta nunca exista.

## Atomicidad de la venta en Turso

Se usa `client.batch(statements, "write")` de `@libsql/client` (o `db.batch` de Drizzle sobre el mismo cliente). Libsql lo ejecuta como `BEGIN IMMEDIATE … COMMIT`; si una sentencia falla, revierte todo. Como SQLite tiene un único escritor, el `MAX(number) + 1` de la factura no puede chocar con otra venta, y el `UNIQUE` lo garantiza igual.

Orden de sentencias dentro del batch (detalle completo en `docs/specs/M2-M4-checkout.md`):

```sql
INSERT INTO sales (...) VALUES (...);
INSERT INTO sale_items (...) VALUES (...);              -- una por línea
UPDATE supplies SET stock = stock - :q, updated_at = :now WHERE id = :supply;   -- una por insumo
INSERT INTO inventory_movements (..., stock_after, ...)
  VALUES (..., (SELECT stock FROM supplies WHERE id = :supply), ...);          -- una por insumo
INSERT INTO payment_attempts (..., status, sale_id, ...) VALUES (..., 'aprobado', :sale_id, ...);
INSERT INTO invoices (id, number, ...)
  VALUES (:id, (SELECT COALESCE(MAX(number), 0) + 1 FROM invoices), ...);
```

Si falta stock, el `UPDATE` viola `CHECK (stock >= 0)`, el batch se revierte entero y el servicio responde `409 SIN_STOCK`. Antes del batch se hace una verificación de lectura para dar un mensaje con el insumo exacto; el `CHECK` es la garantía contra carreras entre dos cajas.

## Consultas del panel (referencia)

```sql
-- Ventas del día (Ecuador): :start y :end calculados en src/lib/dates.ts
SELECT COUNT(*), COALESCE(SUM(total_cents),0) FROM sales
 WHERE status='completada' AND created_at >= :start AND created_at < :end;

-- Más vendidos (hoy o 7 días)
SELECT si.product_id, si.product_name, SUM(si.quantity) AS qty, SUM(si.line_total_cents) AS cents
  FROM sale_items si JOIN sales s ON s.id = si.sale_id
 WHERE s.status='completada' AND s.created_at >= :start AND s.created_at < :end
 GROUP BY si.product_id ORDER BY qty DESC LIMIT 5;

-- Total por forma de pago
SELECT pa.method, SUM(s.total_cents) FROM payment_attempts pa JOIN sales s ON s.id = pa.sale_id
 WHERE pa.status='aprobado' AND s.status='completada' AND s.created_at >= :start AND s.created_at < :end
 GROUP BY pa.method;

-- Stock bajo
SELECT * FROM supplies WHERE active=1 AND stock <= min_stock ORDER BY (stock * 1.0 / NULLIF(min_stock,0));
```
