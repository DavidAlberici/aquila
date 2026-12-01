---
capability: run_subscription_plans_primary
title: "Upgrade & Renew Subscriptions"
slice: subscription_plans
summary: "Implements upgrade & renew subscriptions inside subscription_plans with strict tenant isolation and idempotent contracts."
purposes:
  - manage-subscriptions
exports: [runSubscriptionPlans, getSubscriptionPlansStatus]
calls: 
  - slice: proration_ledger
    symbols: [executeProrationLedger, queryProrationLedger]
  - slice: invoice_generator
    symbols: [getInvoiceGeneratorStatus]
---

# Capability: Upgrade & Renew Subscriptions

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runSubscriptionPlans`, `getSubscriptionPlansStatus` via `aquila-slices/subscription_plans/index.ts`.
