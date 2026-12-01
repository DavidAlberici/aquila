---
slice: feature_store
summary: "Leaf specialist slice under forecast_models dedicated to serve low-latency ml features."
parent: forecast_models
children: []
calls: []
libraries: [sql_pool, cache_redis]
db_prefix: fstor_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `feature_store`

## Domain & Intent
Leaf specialist slice under forecast_models dedicated to serve low-latency ml features.

## Capabilities
- **Serve Low-Latency ML Features** (`capabilities/execute_feature_store.md`) — Serve Low-Latency ML Features
- **Inspect FeatureStore Telemetry** (`capabilities/audit_feature_store_metrics.md`) — Inspect FeatureStore Telemetry

## Database
### `fstor_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `fstor_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `fstor_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
