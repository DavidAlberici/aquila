---
slice: vendor_catalogs
summary: "Leaf specialist slice under purchase_orders dedicated to sync vendor sku price lists."
parent: purchase_orders
children: []
calls: []
libraries: [sql_pool, table_grid]
db_prefix: vendr_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `vendor_catalogs`

## Domain & Intent
Leaf specialist slice under purchase_orders dedicated to sync vendor sku price lists.

## Capabilities
- **Sync Vendor SKU Price Lists** (`capabilities/execute_vendor_catalogs.md`) — Sync Vendor SKU Price Lists
- **Inspect VendorCatalogs Telemetry** (`capabilities/audit_vendor_catalogs_metrics.md`) — Inspect VendorCatalogs Telemetry

## Database
### `vendr_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `vendr_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `vendr_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
