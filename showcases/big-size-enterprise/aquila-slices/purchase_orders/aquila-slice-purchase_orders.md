---
slice: purchase_orders
summary: "Domain slice under supply_orchestrator implementing Supplier Procurement & POs and delegating specialized logic to vendor_catalogs."
parent: supply_orchestrator
children: [vendor_catalogs]
calls: 
  - slice: vendor_catalogs
    symbols: [executeVendorCatalogs, queryVendorCatalogs]
  - slice: warehouse_wms
    symbols: [getWarehouseWmsStatus]
libraries: [sql_pool, decimal_math, form_kit]
db_prefix: purch_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `purchase_orders`

## Domain & Intent
Domain slice under supply_orchestrator implementing Supplier Procurement & POs and delegating specialized logic to vendor_catalogs.

## Capabilities
- **Approve & Issue Purchase Orders** (`capabilities/run_purchase_orders_primary.md`) — Approve & Issue Purchase Orders
- **Configure PurchaseOrders Rules** (`capabilities/configure_purchase_orders.md`) — Configure PurchaseOrders Rules
- *(Delegated to child slice `vendor_catalogs`)* — Specialized child boundary.

## Database
### `purch_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `purch_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `purch_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
