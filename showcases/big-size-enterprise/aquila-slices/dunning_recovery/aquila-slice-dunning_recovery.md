---
slice: dunning_recovery
summary: "Leaf specialist slice under invoice_generator dedicated to automate failed payment dunning."
parent: invoice_generator
children: []
calls: []
libraries: [sql_pool, event_bus]
db_prefix: dunnr_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `dunning_recovery`

## Domain & Intent
Leaf specialist slice under invoice_generator dedicated to automate failed payment dunning.

## Capabilities
- **Automate Failed Payment Dunning** (`capabilities/execute_dunning_recovery.md`) — Automate Failed Payment Dunning
- **Inspect DunningRecovery Telemetry** (`capabilities/audit_dunning_recovery_metrics.md`) — Inspect DunningRecovery Telemetry

## Database
### `dunnr_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `dunnr_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `dunnr_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
