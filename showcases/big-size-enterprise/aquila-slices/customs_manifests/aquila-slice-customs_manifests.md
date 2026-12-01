---
slice: customs_manifests
summary: "Leaf specialist slice under carrier_dispatch dedicated to generate customs commercial manifests."
parent: carrier_dispatch
children: []
calls: []
libraries: [sql_pool, pdf_renderer]
db_prefix: custo_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `customs_manifests`

## Domain & Intent
Leaf specialist slice under carrier_dispatch dedicated to generate customs commercial manifests.

## Capabilities
- **Generate Customs Commercial Manifests** (`capabilities/execute_customs_manifests.md`) — Generate Customs Commercial Manifests
- **Inspect CustomsManifests Telemetry** (`capabilities/audit_customs_manifests_metrics.md`) — Inspect CustomsManifests Telemetry

## Database
### `custo_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `custo_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `custo_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
