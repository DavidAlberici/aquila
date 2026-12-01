---
slice: workspace_provisioning
summary: "Domain slice under tenant_control implementing Tenant Onboarding & Provisioning and delegating specialized logic to quota_enforcer."
parent: tenant_control
children: [quota_enforcer]
calls: 
  - slice: quota_enforcer
    symbols: [executeQuotaEnforcer, queryQuotaEnforcer]
  - slice: identity_federation
    symbols: [getIdentityFederationStatus]
libraries: [sql_pool, event_bus, form_kit]
db_prefix: works_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `workspace_provisioning`

## Domain & Intent
Domain slice under tenant_control implementing Tenant Onboarding & Provisioning and delegating specialized logic to quota_enforcer.

## Capabilities
- **Provision Isolated Workspace** (`capabilities/run_workspace_provisioning_primary.md`) — Provision Isolated Workspace
- **Configure WorkspaceProvisioning Rules** (`capabilities/configure_workspace_provisioning.md`) — Configure WorkspaceProvisioning Rules
- *(Delegated to child slice `quota_enforcer`)* — Specialized child boundary.

## Database
### `works_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `works_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `works_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
