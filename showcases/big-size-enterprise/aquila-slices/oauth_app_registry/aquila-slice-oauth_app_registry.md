---
slice: oauth_app_registry
summary: "Leaf specialist slice under marketplace_listings dedicated to authorize third-party oauth scopes."
parent: marketplace_listings
children: []
calls: []
libraries: [sql_pool, auth_crypto]
db_prefix: oauth_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `oauth_app_registry`

## Domain & Intent
Leaf specialist slice under marketplace_listings dedicated to authorize third-party oauth scopes.

## Capabilities
- **Authorize Third-Party OAuth Scopes** (`capabilities/execute_oauth_app_registry.md`) — Authorize Third-Party OAuth Scopes
- **Inspect OauthAppRegistry Telemetry** (`capabilities/audit_oauth_app_registry_metrics.md`) — Inspect OauthAppRegistry Telemetry

## Database
### `oauth_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `oauth_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `oauth_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
