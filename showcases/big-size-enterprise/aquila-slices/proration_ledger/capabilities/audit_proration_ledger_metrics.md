---
capability: audit_proration_ledger_metrics
title: "Inspect ProrationLedger Telemetry"
slice: proration_ledger
summary: "Implements inspect prorationledger telemetry inside proration_ledger with strict tenant isolation and idempotent contracts."
purposes:
  - compute-prorations
exports: [getProrationLedgerMetrics]
calls: []
---

# Capability: Inspect ProrationLedger Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getProrationLedgerMetrics` via `aquila-slices/proration_ledger/index.ts`.
