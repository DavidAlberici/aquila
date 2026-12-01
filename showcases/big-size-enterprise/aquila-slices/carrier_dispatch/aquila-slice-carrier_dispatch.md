---
slice: carrier_dispatch
summary: "Domain slice under supply_orchestrator implementing Freight Routing & Customs and delegating specialized logic to customs_manifests."
parent: supply_orchestrator
children: [customs_manifests]
calls: 
  - slice: customs_manifests
    symbols: [executeCustomsManifests, queryCustomsManifests]
libraries: [sql_pool, event_bus, pdf_renderer]
db_prefix: carri_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `carrier_dispatch`

## Domain & Intent
Domain slice under supply_orchestrator implementing Freight Routing & Customs and delegating specialized logic to customs_manifests.

## Capabilities
- **Dispatch Multi-Modal Freight Loads** (`capabilities/run_carrier_dispatch_primary.md`) — Dispatch Multi-Modal Freight Loads
- **Configure CarrierDispatch Rules** (`capabilities/configure_carrier_dispatch.md`) — Configure CarrierDispatch Rules
- *(Delegated to child slice `customs_manifests`)* — Specialized child boundary.

## Database
### `carri_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `carri_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `carri_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
