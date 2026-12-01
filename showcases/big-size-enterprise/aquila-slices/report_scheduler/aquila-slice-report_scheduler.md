---
slice: report_scheduler
summary: "Leaf specialist slice under kpi_aggregations dedicated to schedule automated pdf digests."
parent: kpi_aggregations
children: []
calls: []
libraries: [sql_pool, pdf_renderer]
db_prefix: repsc_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `report_scheduler`

## Domain & Intent
Leaf specialist slice under kpi_aggregations dedicated to schedule automated pdf digests.

## Capabilities
- **Schedule Automated PDF Digests** (`capabilities/execute_report_scheduler.md`) — Schedule Automated PDF Digests
- **Inspect ReportScheduler Telemetry** (`capabilities/audit_report_scheduler_metrics.md`) — Inspect ReportScheduler Telemetry

## Database
### `repsc_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `repsc_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `repsc_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
