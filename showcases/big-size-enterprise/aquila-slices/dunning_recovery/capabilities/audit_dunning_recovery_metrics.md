---
capability: audit_dunning_recovery_metrics
title: "Inspect DunningRecovery Telemetry"
slice: dunning_recovery
summary: "Implements inspect dunningrecovery telemetry inside dunning_recovery with strict tenant isolation and idempotent contracts."
purposes:
  - automate-dunning
exports: [getDunningRecoveryMetrics]
calls: []
---

# Capability: Inspect DunningRecovery Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getDunningRecoveryMetrics` via `aquila-slices/dunning_recovery/index.ts`.
