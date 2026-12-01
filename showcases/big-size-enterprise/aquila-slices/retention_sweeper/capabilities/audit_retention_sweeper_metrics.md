---
capability: audit_retention_sweeper_metrics
title: "Inspect RetentionSweeper Telemetry"
slice: retention_sweeper
summary: "Implements inspect retentionsweeper telemetry inside retention_sweeper with strict tenant isolation and idempotent contracts."
purposes:
  - enforce-retention-ttls
exports: [getRetentionSweeperMetrics]
calls: []
---

# Capability: Inspect RetentionSweeper Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getRetentionSweeperMetrics` via `aquila-slices/retention_sweeper/index.ts`.
