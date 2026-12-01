---
slice: compliance_vault
summary: "Root orchestrator for Trust, Audit & Regulatory Compliance, coordinating audit_trail, dsar_workflows, evidence_collector and cross-domain integrations."
parent: null
children: [audit_trail, dsar_workflows, evidence_collector]
calls: 
  - slice: audit_trail
    symbols: [runAuditTrail, getAuditTrailStatus]
  - slice: dsar_workflows
    symbols: [runDsarWorkflows, getDsarWorkflowsStatus]
  - slice: evidence_collector
    symbols: [runEvidenceCollector, getEvidenceCollectorStatus]
  - slice: tenant_control
    symbols: [getTenantControlSummary]
  - slice: billing_engine
    symbols: [getBillingEngineSummary]
  - slice: partner_gateway
    symbols: [getPartnerGatewaySummary]
libraries: [sql_pool, auth_crypto, pdf_renderer, table_grid]
db_prefix: compl_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `compliance_vault`

## Domain & Intent
Root orchestrator for Trust, Audit & Regulatory Compliance, coordinating audit_trail, dsar_workflows, evidence_collector and cross-domain integrations.

## Capabilities
- **ComplianceVault Console & Overview** (`capabilities/manage_compliance_vault_console.md`) — ComplianceVault Console & Overview
- **Coordinate ComplianceVault Workflows** (`capabilities/coordinate_compliance_vault_workflows.md`) — Coordinate ComplianceVault Workflows
- *(Delegated to child slice `audit_trail`)* — Specialized child boundary.
- *(Delegated to child slice `dsar_workflows`)* — Specialized child boundary.
- *(Delegated to child slice `evidence_collector`)* — Specialized child boundary.

## Database
### `compl_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `compl_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `compl_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
