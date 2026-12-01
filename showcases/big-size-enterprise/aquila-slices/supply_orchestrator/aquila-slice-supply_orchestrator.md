---
slice: supply_orchestrator
summary: "Root orchestrator for Global Supply Chain & Logistics, coordinating purchase_orders, warehouse_wms, carrier_dispatch and cross-domain integrations."
parent: null
children: [purchase_orders, warehouse_wms, carrier_dispatch]
calls: 
  - slice: purchase_orders
    symbols: [runPurchaseOrders, getPurchaseOrdersStatus]
  - slice: warehouse_wms
    symbols: [runWarehouseWms, getWarehouseWmsStatus]
  - slice: carrier_dispatch
    symbols: [runCarrierDispatch, getCarrierDispatchStatus]
  - slice: tenant_control
    symbols: [verifyTenantControlState]
  - slice: billing_engine
    symbols: [executeBillingEngineAction]
libraries: [sql_pool, event_bus, table_grid, chart_engine]
db_prefix: suppl_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `supply_orchestrator`

## Domain & Intent
Root orchestrator for Global Supply Chain & Logistics, coordinating purchase_orders, warehouse_wms, carrier_dispatch and cross-domain integrations.

## Capabilities
- **SupplyOrchestrator Console & Overview** (`capabilities/manage_supply_orchestrator_console.md`) — SupplyOrchestrator Console & Overview
- **Coordinate SupplyOrchestrator Workflows** (`capabilities/coordinate_supply_orchestrator_workflows.md`) — Coordinate SupplyOrchestrator Workflows
- *(Delegated to child slice `purchase_orders`)* — Specialized child boundary.
- *(Delegated to child slice `warehouse_wms`)* — Specialized child boundary.
- *(Delegated to child slice `carrier_dispatch`)* — Specialized child boundary.

## Database
### `suppl_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `suppl_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `suppl_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
