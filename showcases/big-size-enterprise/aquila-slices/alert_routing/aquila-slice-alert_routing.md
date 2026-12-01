---
slice: alert_routing
summary: "Leaf specialist slice under anomaly_detector dedicated to route pager & slack alerts."
parent: anomaly_detector
children: []
calls: []
libraries: [sql_pool, event_bus, form_kit]
db_prefix: alert_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `alert_routing`

## Domain & Intent
Leaf specialist slice under anomaly_detector dedicated to route pager & slack alerts.

## Capabilities
- **Route Pager & Slack Alerts** (`capabilities/execute_alert_routing.md`) — Route Pager & Slack Alerts
- **Inspect AlertRouting Telemetry** (`capabilities/audit_alert_routing_metrics.md`) — Inspect AlertRouting Telemetry

## Database
### `alert_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `alert_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `alert_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
