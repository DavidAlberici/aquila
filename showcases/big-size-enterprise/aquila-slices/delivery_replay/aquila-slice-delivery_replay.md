---
slice: delivery_replay
summary: "Leaf specialist slice under webhook_dispatcher dedicated to inspect & replay failed deliveries."
parent: webhook_dispatcher
children: []
calls: []
libraries: [sql_pool, table_grid]
db_prefix: repla_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `delivery_replay`

## Domain & Intent
Leaf specialist slice under webhook_dispatcher dedicated to inspect & replay failed deliveries.

## Capabilities
- **Inspect & Replay Failed Deliveries** (`capabilities/execute_delivery_replay.md`) — Inspect & Replay Failed Deliveries
- **Inspect DeliveryReplay Telemetry** (`capabilities/audit_delivery_replay_metrics.md`) — Inspect DeliveryReplay Telemetry

## Database
### `repla_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `repla_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `repla_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
