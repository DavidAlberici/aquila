---
slice: evidence_collector
summary: "Domain slice under compliance_vault implementing SOC2 & ISO Evidence Packs and delegating specialized logic to policy_attestations."
parent: compliance_vault
children: [policy_attestations]
calls: 
  - slice: policy_attestations
    symbols: [executePolicyAttestations, queryPolicyAttestations]
libraries: [sql_pool, pdf_renderer]
db_prefix: evidn_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `evidence_collector`

## Domain & Intent
Domain slice under compliance_vault implementing SOC2 & ISO Evidence Packs and delegating specialized logic to policy_attestations.

## Capabilities
- **Compile Automated SOC2 Evidence Packs** (`capabilities/run_evidence_collector_primary.md`) — Compile Automated SOC2 Evidence Packs
- **Configure EvidenceCollector Rules** (`capabilities/configure_evidence_collector.md`) — Configure EvidenceCollector Rules
- *(Delegated to child slice `policy_attestations`)* — Specialized child boundary.

## Database
### `evidn_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `evidn_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `evidn_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
