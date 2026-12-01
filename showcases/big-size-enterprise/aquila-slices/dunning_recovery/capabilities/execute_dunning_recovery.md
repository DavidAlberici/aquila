---
capability: execute_dunning_recovery
title: "Automate Failed Payment Dunning"
slice: dunning_recovery
summary: "Implements automate failed payment dunning inside dunning_recovery with strict tenant isolation and idempotent contracts."
purposes:
  - automate-dunning
exports: [executeDunningRecovery, queryDunningRecovery]
calls: []
---

# Capability: Automate Failed Payment Dunning

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeDunningRecovery`, `queryDunningRecovery` via `aquila-slices/dunning_recovery/index.ts`.
