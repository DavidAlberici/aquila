---
slice: audit_trail
summary: "Domain slice under compliance_vault implementing Tamper-Evident Audit Logging and delegating specialized logic to siem_forwarder."
parent: compliance_vault
children: [siem_forwarder]
calls: 
  - slice: siem_forwarder
    symbols: [executeSiemForwarder, querySiemForwarder]
  - slice: dsar_workflows
    symbols: [getDsarWorkflowsStatus]
libraries: [sql_pool, auth_crypto, table_grid]
db_prefix: audit_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `audit_trail`

## Domain & Intent
Domain slice under compliance_vault implementing Tamper-Evident Audit Logging and delegating specialized logic to siem_forwarder.

## Capabilities
- **Record Hash-Chained Audit Events** (`capabilities/run_audit_trail_primary.md`) — Record Hash-Chained Audit Events
- **Configure AuditTrail Rules** (`capabilities/configure_audit_trail.md`) — Configure AuditTrail Rules
- *(Delegated to child slice `siem_forwarder`)* — Specialized child boundary.

## Database
### `audit_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `audit_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `audit_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
