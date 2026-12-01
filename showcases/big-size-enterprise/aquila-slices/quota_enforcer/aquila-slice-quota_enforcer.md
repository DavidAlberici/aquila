---
slice: quota_enforcer
summary: "Leaf specialist slice under workspace_provisioning dedicated to enforce tenant resource quotas."
parent: workspace_provisioning
children: []
calls: []
libraries: [sql_pool, cache_redis]
db_prefix: quota_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `quota_enforcer`

## Domain & Intent
Leaf specialist slice under workspace_provisioning dedicated to enforce tenant resource quotas.

## Capabilities
- **Enforce Tenant Resource Quotas** (`capabilities/execute_quota_enforcer.md`) — Enforce Tenant Resource Quotas
- **Inspect QuotaEnforcer Telemetry** (`capabilities/audit_quota_enforcer_metrics.md`) — Inspect QuotaEnforcer Telemetry

## Database
### `quota_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `quota_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `quota_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
