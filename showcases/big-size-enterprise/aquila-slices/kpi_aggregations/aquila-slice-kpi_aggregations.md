---
slice: kpi_aggregations
summary: "Domain slice under analytics_hub implementing Executive KPI Dashboards and delegating specialized logic to report_scheduler."
parent: analytics_hub
children: [report_scheduler]
calls: 
  - slice: report_scheduler
    symbols: [executeReportScheduler, queryReportScheduler]
  - slice: forecast_models
    symbols: [getForecastModelsStatus]
libraries: [sql_pool, cache_redis, chart_engine]
db_prefix: kpiag_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `kpi_aggregations`

## Domain & Intent
Domain slice under analytics_hub implementing Executive KPI Dashboards and delegating specialized logic to report_scheduler.

## Capabilities
- **Visualize Live Operational KPIs** (`capabilities/run_kpi_aggregations_primary.md`) — Visualize Live Operational KPIs
- **Configure KpiAggregations Rules** (`capabilities/configure_kpi_aggregations.md`) — Configure KpiAggregations Rules
- *(Delegated to child slice `report_scheduler`)* — Specialized child boundary.

## Database
### `kpiag_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `kpiag_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `kpiag_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
