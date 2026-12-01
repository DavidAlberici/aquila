---
slice: webhook_dispatcher
summary: "Domain slice under partner_gateway implementing Outbound Webhooks & Event Streams and delegating specialized logic to delivery_replay."
parent: partner_gateway
children: [delivery_replay]
calls: 
  - slice: delivery_replay
    symbols: [executeDeliveryReplay, queryDeliveryReplay]
  - slice: marketplace_listings
    symbols: [getMarketplaceListingsStatus]
libraries: [sql_pool, cache_redis, event_bus]
db_prefix: webhk_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `webhook_dispatcher`

## Domain & Intent
Domain slice under partner_gateway implementing Outbound Webhooks & Event Streams and delegating specialized logic to delivery_replay.

## Capabilities
- **Deliver HMAC-Signed Webhooks** (`capabilities/run_webhook_dispatcher_primary.md`) — Deliver HMAC-Signed Webhooks
- **Configure WebhookDispatcher Rules** (`capabilities/configure_webhook_dispatcher.md`) — Configure WebhookDispatcher Rules
- *(Delegated to child slice `delivery_replay`)* — Specialized child boundary.

## Database
### `webhk_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `webhk_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `webhk_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
