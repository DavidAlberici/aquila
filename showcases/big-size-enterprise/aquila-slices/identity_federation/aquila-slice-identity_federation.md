---
slice: identity_federation
summary: "Domain slice under tenant_control implementing Enterprise SSO & Directory Sync and delegating specialized logic to scim_directory."
parent: tenant_control
children: [scim_directory]
calls: 
  - slice: scim_directory
    symbols: [executeScimDirectory, queryScimDirectory]
  - slice: access_policies
    symbols: [getAccessPoliciesStatus]
libraries: [sql_pool, auth_crypto, telemetry_core]
db_prefix: idfed_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `identity_federation`

## Domain & Intent
Domain slice under tenant_control implementing Enterprise SSO & Directory Sync and delegating specialized logic to scim_directory.

## Capabilities
- **SAML & OIDC Federated Login** (`capabilities/run_identity_federation_primary.md`) — SAML & OIDC Federated Login
- **Configure IdentityFederation Rules** (`capabilities/configure_identity_federation.md`) — Configure IdentityFederation Rules
- *(Delegated to child slice `scim_directory`)* — Specialized child boundary.

## Database
### `idfed_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `idfed_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `idfed_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
