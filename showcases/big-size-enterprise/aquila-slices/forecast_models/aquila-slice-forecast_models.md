---
slice: forecast_models
summary: "Domain slice under analytics_hub implementing Demand & Capacity Forecasting and delegating specialized logic to feature_store."
parent: analytics_hub
children: [feature_store]
calls: 
  - slice: feature_store
    symbols: [executeFeatureStore, queryFeatureStore]
  - slice: anomaly_detector
    symbols: [getAnomalyDetectorStatus]
libraries: [sql_pool, telemetry_core, chart_engine]
db_prefix: forcs_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `forecast_models`

## Domain & Intent
Domain slice under analytics_hub implementing Demand & Capacity Forecasting and delegating specialized logic to feature_store.

## Capabilities
- **Run Rolling Demand Forecasts** (`capabilities/run_forecast_models_primary.md`) — Run Rolling Demand Forecasts
- **Configure ForecastModels Rules** (`capabilities/configure_forecast_models.md`) — Configure ForecastModels Rules
- *(Delegated to child slice `feature_store`)* — Specialized child boundary.

## Database
### `forcs_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `forcs_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `forcs_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
