---
slice: access_policies
summary: "Domain slice under tenant_control implementing Role & Policy Governance and delegating specialized logic to api_key_vault."
parent: tenant_control
children: [api_key_vault]
calls: 
  - slice: api_key_vault
    symbols: [executeApiKeyVault, queryApiKeyVault]
libraries: [sql_pool, cache_redis, table_grid]
db_prefix: accpo_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `access_policies`

## Domain & Intent
Domain slice under tenant_control implementing Role & Policy Governance and delegating specialized logic to api_key_vault.

## Capabilities
- **Manage Custom RBAC Roles** (`capabilities/run_access_policies_primary.md`) — Manage Custom RBAC Roles
- **Configure AccessPolicies Rules** (`capabilities/configure_access_policies.md`) — Configure AccessPolicies Rules
- *(Delegated to child slice `api_key_vault`)* — Specialized child boundary.

## Database
### `accpo_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `accpo_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `accpo_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
