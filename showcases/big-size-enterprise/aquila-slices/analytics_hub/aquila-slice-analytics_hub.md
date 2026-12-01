---
slice: analytics_hub
summary: "Root orchestrator for Enterprise Analytics & AI Insights, coordinating kpi_aggregations, forecast_models, anomaly_detector and cross-domain integrations."
parent: null
children: [kpi_aggregations, forecast_models, anomaly_detector]
calls: 
  - slice: kpi_aggregations
    symbols: [runKpiAggregations, getKpiAggregationsStatus]
  - slice: forecast_models
    symbols: [runForecastModels, getForecastModelsStatus]
  - slice: anomaly_detector
    symbols: [runAnomalyDetector, getAnomalyDetectorStatus]
  - slice: tenant_control
    symbols: [getTenantControlSummary]
  - slice: billing_engine
    symbols: [getBillingEngineSummary]
  - slice: supply_orchestrator
    symbols: [getSupplyOrchestratorSummary]
libraries: [sql_pool, chart_engine, table_grid, feature_flags]
db_prefix: analy_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `analytics_hub`

## Domain & Intent
Root orchestrator for Enterprise Analytics & AI Insights, coordinating kpi_aggregations, forecast_models, anomaly_detector and cross-domain integrations.

## Capabilities
- **AnalyticsHub Console & Overview** (`capabilities/manage_analytics_hub_console.md`) — AnalyticsHub Console & Overview
- **Coordinate AnalyticsHub Workflows** (`capabilities/coordinate_analytics_hub_workflows.md`) — Coordinate AnalyticsHub Workflows
- *(Delegated to child slice `kpi_aggregations`)* — Specialized child boundary.
- *(Delegated to child slice `forecast_models`)* — Specialized child boundary.
- *(Delegated to child slice `anomaly_detector`)* — Specialized child boundary.

## Database
### `analy_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `analy_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `analy_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
