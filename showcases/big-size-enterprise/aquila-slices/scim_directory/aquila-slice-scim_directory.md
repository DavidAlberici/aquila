---
slice: scim_directory
summary: "Leaf specialist slice under identity_federation dedicated to automated scim group sync."
parent: identity_federation
children: []
calls: []
libraries: [sql_pool, event_bus]
db_prefix: scimd_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `scim_directory`

## Domain & Intent
Leaf specialist slice under identity_federation dedicated to automated scim group sync.

## Capabilities
- **Automated SCIM Group Sync** (`capabilities/execute_scim_directory.md`) — Automated SCIM Group Sync
- **Inspect ScimDirectory Telemetry** (`capabilities/audit_scim_directory_metrics.md`) — Inspect ScimDirectory Telemetry

## Database
### `scimd_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `scimd_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `scimd_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
