---
slice: dsar_workflows
summary: "Domain slice under compliance_vault implementing Data Privacy & Subject Requests and delegating specialized logic to retention_sweeper."
parent: compliance_vault
children: [retention_sweeper]
calls: 
  - slice: retention_sweeper
    symbols: [executeRetentionSweeper, queryRetentionSweeper]
  - slice: evidence_collector
    symbols: [getEvidenceCollectorStatus]
libraries: [sql_pool, event_bus, form_kit]
db_prefix: dsarw_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `dsar_workflows`

## Domain & Intent
Domain slice under compliance_vault implementing Data Privacy & Subject Requests and delegating specialized logic to retention_sweeper.

## Capabilities
- **Fulfill GDPR Export & Erasure Requests** (`capabilities/run_dsar_workflows_primary.md`) — Fulfill GDPR Export & Erasure Requests
- **Configure DsarWorkflows Rules** (`capabilities/configure_dsar_workflows.md`) — Configure DsarWorkflows Rules
- *(Delegated to child slice `retention_sweeper`)* — Specialized child boundary.

## Database
### `dsarw_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `dsarw_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `dsarw_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
