---
slice: api_key_vault
summary: "Leaf specialist slice under access_policies dedicated to issue & rotate service api keys."
parent: access_policies
children: []
calls: []
libraries: [sql_pool, auth_crypto]
db_prefix: apiky_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `api_key_vault`

## Domain & Intent
Leaf specialist slice under access_policies dedicated to issue & rotate service api keys.

## Capabilities
- **Issue & Rotate Service API Keys** (`capabilities/execute_api_key_vault.md`) — Issue & Rotate Service API Keys
- **Inspect ApiKeyVault Telemetry** (`capabilities/audit_api_key_vault_metrics.md`) — Inspect ApiKeyVault Telemetry

## Database
### `apiky_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `apiky_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `apiky_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
