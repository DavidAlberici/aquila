---
slice: marketplace_listings
summary: "Domain slice under partner_gateway implementing Integration App Marketplace and delegating specialized logic to oauth_app_registry."
parent: partner_gateway
children: [oauth_app_registry]
calls: 
  - slice: oauth_app_registry
    symbols: [executeOauthAppRegistry, queryOauthAppRegistry]
  - slice: sandbox_simulator
    symbols: [getSandboxSimulatorStatus]
libraries: [sql_pool, form_kit, table_grid]
db_prefix: mktpl_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `marketplace_listings`

## Domain & Intent
Domain slice under partner_gateway implementing Integration App Marketplace and delegating specialized logic to oauth_app_registry.

## Capabilities
- **Publish & Install Marketplace Apps** (`capabilities/run_marketplace_listings_primary.md`) — Publish & Install Marketplace Apps
- **Configure MarketplaceListings Rules** (`capabilities/configure_marketplace_listings.md`) — Configure MarketplaceListings Rules
- *(Delegated to child slice `oauth_app_registry`)* — Specialized child boundary.

## Database
### `mktpl_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `mktpl_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `mktpl_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
