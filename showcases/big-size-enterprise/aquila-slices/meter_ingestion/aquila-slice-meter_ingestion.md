---
slice: meter_ingestion
summary: "Domain slice under billing_engine implementing Real-Time Usage Metering and delegating specialized logic to rating_calculator."
parent: billing_engine
children: [rating_calculator]
calls: 
  - slice: rating_calculator
    symbols: [executeRatingCalculator, queryRatingCalculator]
  - slice: subscription_plans
    symbols: [getSubscriptionPlansStatus]
libraries: [sql_pool, cache_redis, telemetry_core]
db_prefix: meter_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `meter_ingestion`

## Domain & Intent
Domain slice under billing_engine implementing Real-Time Usage Metering and delegating specialized logic to rating_calculator.

## Capabilities
- **Ingest High-Volume Usage Events** (`capabilities/run_meter_ingestion_primary.md`) — Ingest High-Volume Usage Events
- **Configure MeterIngestion Rules** (`capabilities/configure_meter_ingestion.md`) — Configure MeterIngestion Rules
- *(Delegated to child slice `rating_calculator`)* — Specialized child boundary.

## Database
### `meter_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `meter_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `meter_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
