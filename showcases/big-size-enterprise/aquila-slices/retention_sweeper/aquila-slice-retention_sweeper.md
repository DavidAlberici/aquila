---
slice: retention_sweeper
summary: "Leaf specialist slice under dsar_workflows dedicated to enforce automated data retention ttls."
parent: dsar_workflows
children: []
calls: []
libraries: [sql_pool, telemetry_core]
db_prefix: reten_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `retention_sweeper`

## Domain & Intent
Leaf specialist slice under dsar_workflows dedicated to enforce automated data retention ttls.

## Capabilities
- **Enforce Automated Data Retention TTLs** (`capabilities/execute_retention_sweeper.md`) — Enforce Automated Data Retention TTLs
- **Inspect RetentionSweeper Telemetry** (`capabilities/audit_retention_sweeper_metrics.md`) — Inspect RetentionSweeper Telemetry

## Database
### `reten_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `reten_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `reten_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
