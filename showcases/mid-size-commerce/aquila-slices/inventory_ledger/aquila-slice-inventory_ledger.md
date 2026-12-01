---
slice: inventory_ledger
summary: "Child slice of product_catalog maintaining multi-warehouse stock counts, append-only ledger movements, and TTL-backed checkout reservations."
parent: product_catalog
children: []
calls: []
libraries: [postgres_client, observability_kit]
db_prefix: inven_
policy:
  preset: migration-gated
  instructions:
    - "All stock decrements must execute inside SERIALIZABLE or SELECT FOR UPDATE transactions to prevent overselling."
---

# Aquila Slice: `inventory_ledger`

## Domain & Intent
Provides an auditable, double-entry inventory ledger (`inven_stock_levels`, `inven_reservations`) tracking on-hand vs. reserved quantities per SKU and warehouse.

## Capabilities
- **Track Warehouse Stock** (`capabilities/track_warehouse_stock.md`) — Reads live availability, reserves batches atomically, and expires abandoned holds.

## Database
### `inven_stock_levels`
- `sku` (text): Primary key (part 1)
- `warehouse_code` (text): Primary key (part 2), e.g. `EU-MAD-01`
- `on_hand` (integer): Physical units available in warehouse
- `reserved` (integer): Units currently held by active checkout reservations
- `updated_at` (timestamptz): Last stock movement timestamp

### `inven_reservations`
- `id` (uuid): Primary key
- `order_id` (uuid): Logical order reference
- `sku` (text): Reserved SKU
- `quantity` (integer): Reserved unit count (> 0)
- `expires_at` (timestamptz): Automatic hold expiry (15 minutes)
- `status` (text): `held` | `committed` | `released`

## Non-Functional Requirements
- **Consistency:** Zero oversell guarantee under 200 concurrent checkouts for the same SKU (`SELECT ... FOR UPDATE` ordered by SKU to prevent deadlocks).
- **Housekeeping:** Background sweep releases expired `held` reservations every 60 seconds.
