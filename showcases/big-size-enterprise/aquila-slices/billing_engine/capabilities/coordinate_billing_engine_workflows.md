---
capability: coordinate_billing_engine_workflows
title: "Coordinate BillingEngine Workflows"
slice: billing_engine
summary: "Implements coordinate billingengine workflows inside billing_engine with strict tenant isolation and idempotent contracts."
purposes:
  - subscription-lifecycle
exports: [executeBillingEngineAction, verifyBillingEngineState]
calls: []
---

# Capability: Coordinate BillingEngine Workflows

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/billing/workflows` and exports `executeBillingEngineAction`, `verifyBillingEngineState`.
