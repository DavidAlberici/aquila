---
slice: policy_attestations
summary: "Leaf specialist slice under evidence_collector dedicated to track annual staff policy attestations."
parent: evidence_collector
children: []
calls: []
libraries: [sql_pool, form_kit]
db_prefix: attes_
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `policy_attestations`

## Domain & Intent
Leaf specialist slice under evidence_collector dedicated to track annual staff policy attestations.

## Capabilities
- **Track Annual Staff Policy Attestations** (`capabilities/execute_policy_attestations.md`) — Track Annual Staff Policy Attestations
- **Inspect PolicyAttestations Telemetry** (`capabilities/audit_policy_attestations_metrics.md`) — Inspect PolicyAttestations Telemetry

## Database
### `attes_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `attes_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `attes_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
