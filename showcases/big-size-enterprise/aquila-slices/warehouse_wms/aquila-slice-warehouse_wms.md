---
slice: warehouse_wms
summary: "Domain slice under supply_orchestrator implementing Warehouse & Inventory Operations and delegating specialized logic to barcode_picking."
parent: supply_orchestrator
children: [barcode_picking]
calls: 
  - slice: barcode_picking
    symbols: [executeBarcodePicking, queryBarcodePicking]
  - slice: carrier_dispatch
    symbols: [getCarrierDispatchStatus]
libraries: [sql_pool, cache_redis, table_grid]
db_prefix: wareh_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `warehouse_wms`

## Domain & Intent
Domain slice under supply_orchestrator implementing Warehouse & Inventory Operations and delegating specialized logic to barcode_picking.

## Capabilities
- **Track Multi-Warehouse Bin Stock** (`capabilities/run_warehouse_wms_primary.md`) — Track Multi-Warehouse Bin Stock
- **Configure WarehouseWms Rules** (`capabilities/configure_warehouse_wms.md`) — Configure WarehouseWms Rules
- *(Delegated to child slice `barcode_picking`)* — Specialized child boundary.

## Database
### `wareh_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `wareh_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `wareh_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
