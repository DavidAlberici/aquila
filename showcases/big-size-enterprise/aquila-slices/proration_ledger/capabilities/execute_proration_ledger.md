---
capability: execute_proration_ledger
title: "Compute Mid-Cycle Prorations"
slice: proration_ledger
summary: "Implements compute mid-cycle prorations inside proration_ledger with strict tenant isolation and idempotent contracts."
purposes:
  - compute-prorations
exports: [executeProrationLedger, queryProrationLedger]
calls: []
---

# Capability: Compute Mid-Cycle Prorations

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeProrationLedger`, `queryProrationLedger` via `aquila-slices/proration_ledger/index.ts`.
