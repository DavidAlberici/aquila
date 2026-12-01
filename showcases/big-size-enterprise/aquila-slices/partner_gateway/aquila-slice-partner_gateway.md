---
slice: partner_gateway
summary: "Root orchestrator for Partner Portal & Extensibility, coordinating webhook_dispatcher, marketplace_listings, sandbox_simulator and cross-domain integrations."
parent: null
children: [webhook_dispatcher, marketplace_listings, sandbox_simulator]
calls: 
  - slice: webhook_dispatcher
    symbols: [runWebhookDispatcher, getWebhookDispatcherStatus]
  - slice: marketplace_listings
    symbols: [runMarketplaceListings, getMarketplaceListingsStatus]
  - slice: sandbox_simulator
    symbols: [runSandboxSimulator, getSandboxSimulatorStatus]
  - slice: tenant_control
    symbols: [verifyTenantControlState]
  - slice: analytics_hub
    symbols: [getAnalyticsHubSummary]
libraries: [sql_pool, event_bus, table_grid, feature_flags]
db_prefix: partn_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `partner_gateway`

## Domain & Intent
Root orchestrator for Partner Portal & Extensibility, coordinating webhook_dispatcher, marketplace_listings, sandbox_simulator and cross-domain integrations.

## Capabilities
- **PartnerGateway Console & Overview** (`capabilities/manage_partner_gateway_console.md`) — PartnerGateway Console & Overview
- **Coordinate PartnerGateway Workflows** (`capabilities/coordinate_partner_gateway_workflows.md`) — Coordinate PartnerGateway Workflows
- *(Delegated to child slice `webhook_dispatcher`)* — Specialized child boundary.
- *(Delegated to child slice `marketplace_listings`)* — Specialized child boundary.
- *(Delegated to child slice `sandbox_simulator`)* — Specialized child boundary.

## Database
### `partn_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `partn_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `partn_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
