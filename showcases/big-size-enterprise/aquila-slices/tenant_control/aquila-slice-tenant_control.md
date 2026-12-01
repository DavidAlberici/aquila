---
slice: tenant_control
summary: "Root orchestrator for Platform Core & Multi-Tenancy, coordinating workspace_provisioning, identity_federation, access_policies and cross-domain integrations."
parent: null
children: [workspace_provisioning, identity_federation, access_policies]
calls: 
  - slice: workspace_provisioning
    symbols: [runWorkspaceProvisioning, getWorkspaceProvisioningStatus]
  - slice: identity_federation
    symbols: [runIdentityFederation, getIdentityFederationStatus]
  - slice: access_policies
    symbols: [runAccessPolicies, getAccessPoliciesStatus]
libraries: [sql_pool, auth_crypto, telemetry_core, table_grid]
db_prefix: tenan_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `tenant_control`

## Domain & Intent
Root orchestrator for Platform Core & Multi-Tenancy, coordinating workspace_provisioning, identity_federation, access_policies and cross-domain integrations.

## Capabilities
- **TenantControl Console & Overview** (`capabilities/manage_tenant_control_console.md`) — TenantControl Console & Overview
- **Coordinate TenantControl Workflows** (`capabilities/coordinate_tenant_control_workflows.md`) — Coordinate TenantControl Workflows
- *(Delegated to child slice `workspace_provisioning`)* — Specialized child boundary.
- *(Delegated to child slice `identity_federation`)* — Specialized child boundary.
- *(Delegated to child slice `access_policies`)* — Specialized child boundary.

## Database
### `tenan_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `tenan_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `tenan_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
