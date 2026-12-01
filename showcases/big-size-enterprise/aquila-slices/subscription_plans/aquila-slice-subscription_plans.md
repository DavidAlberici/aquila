---
slice: subscription_plans
summary: "Domain slice under billing_engine implementing Subscription & Contract Lifecycle and delegating specialized logic to proration_ledger."
parent: billing_engine
children: [proration_ledger]
calls: 
  - slice: proration_ledger
    symbols: [executeProrationLedger, queryProrationLedger]
  - slice: invoice_generator
    symbols: [getInvoiceGeneratorStatus]
libraries: [sql_pool, decimal_math, form_kit]
db_prefix: subpl_
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Slice: `subscription_plans`

## Domain & Intent
Domain slice under billing_engine implementing Subscription & Contract Lifecycle and delegating specialized logic to proration_ledger.

## Capabilities
- **Upgrade & Renew Subscriptions** (`capabilities/run_subscription_plans_primary.md`) — Upgrade & Renew Subscriptions
- **Configure SubscriptionPlans Rules** (`capabilities/configure_subscription_plans.md`) — Configure SubscriptionPlans Rules
- *(Delegated to child slice `proration_ledger`)* — Specialized child boundary.

## Database
### `subpl_records`
- `id` (uuid): Primary key
- `tenant_id` (uuid): Tenant scope identifier
- `status` (text): `active` | `pending` | `archived`
- `payload_json` (jsonb): Domain state snapshot
- `updated_at` (timestamptz): Last update timestamp

### `subpl_events`
- `id` (uuid): Primary key
- `record_id` (uuid): References `subpl_records.id`
- `event_type` (text): State transition event name
- `created_at` (timestamptz): Event timestamp

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
