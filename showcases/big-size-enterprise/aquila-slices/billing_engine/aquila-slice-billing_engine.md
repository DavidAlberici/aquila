---
slice: billing_engine
summary: "Root orchestrator for Revenue, Metering & FinOps, coordinating meter_ingestion, subscription_plans, invoice_generator and cross-domain integrations."
parent: null
children: [meter_ingestion, subscription_plans, invoice_generator]
calls: 
  - slice: meter_ingestion
    symbols: [runMeterIngestion, getMeterIngestionStatus]
  - slice: subscription_plans
    symbols: [runSubscriptionPlans, getSubscriptionPlansStatus]
  - slice: invoice_generator
    symbols: [runInvoiceGenerator, getInvoiceGeneratorStatus]
  - slice: tenant_control
    symbols: [verifyTenantControlState]
libraries: [sql_pool, decimal_math, event_bus, table_grid]
db_prefix: billg_
policy:
  preset: locked
  instructions: []
---

# Aquila Slice: `billing_engine`

## Domain & Intent
Root orchestrator for Revenue, Metering & FinOps, coordinating meter_ingestion, subscription_plans, invoice_generator and cross-domain integrations.

## Capabilities
- **BillingEngine Console & Overview** (`capabilities/manage_billing_engine_console.md`) — BillingEngine Console & Overview
- **Coordinate BillingEngine Workflows** (`capabilities/coordinate_billing_engine_workflows.md`) — Coordinate BillingEngine Workflows
- *(Delegated to child slice `meter_ingestion`)* — Specialized child boundary.
- *(Delegated to child slice `subscription_plans`)* — Specialized child boundary.
- *(Delegated to child slice `invoice_generator`)* — Specialized child boundary.

## Database
### `billg_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `billg_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `billg_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
