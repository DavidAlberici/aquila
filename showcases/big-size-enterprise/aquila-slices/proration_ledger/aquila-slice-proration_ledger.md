---
slice: proration_ledger
summary: "Leaf specialist slice under subscription_plans dedicated to compute mid-cycle prorations."
parent: subscription_plans
children: []
calls: []
libraries: [sql_pool, decimal_math]
db_prefix: prora_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `proration_ledger`

## Domain & Intent
Leaf specialist slice under subscription_plans dedicated to compute mid-cycle prorations.

## Capabilities
- **Compute Mid-Cycle Prorations** (`capabilities/execute_proration_ledger.md`) — Compute Mid-Cycle Prorations
- **Inspect ProrationLedger Telemetry** (`capabilities/audit_proration_ledger_metrics.md`) — Inspect ProrationLedger Telemetry

## Database
### `prora_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `prora_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `prora_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
