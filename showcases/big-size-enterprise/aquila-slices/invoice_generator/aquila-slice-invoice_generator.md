---
slice: invoice_generator
summary: "Domain slice under billing_engine implementing Invoicing & Payment Collections and delegating specialized logic to dunning_recovery."
parent: billing_engine
children: [dunning_recovery]
calls: 
  - slice: dunning_recovery
    symbols: [executeDunningRecovery, queryDunningRecovery]
libraries: [sql_pool, decimal_math, pdf_renderer]
db_prefix: invgn_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `invoice_generator`

## Domain & Intent
Domain slice under billing_engine implementing Invoicing & Payment Collections and delegating specialized logic to dunning_recovery.

## Capabilities
- **Issue Enterprise PDF Invoices** (`capabilities/run_invoice_generator_primary.md`) — Issue Enterprise PDF Invoices
- **Configure InvoiceGenerator Rules** (`capabilities/configure_invoice_generator.md`) — Configure InvoiceGenerator Rules
- *(Delegated to child slice `dunning_recovery`)* — Specialized child boundary.

## Database
### `invgn_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `invgn_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `invgn_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
