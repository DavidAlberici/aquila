---
capability: execute_retention_sweeper
title: "Enforce Automated Data Retention TTLs"
slice: retention_sweeper
summary: "Implements enforce automated data retention ttls inside retention_sweeper with strict tenant isolation and idempotent contracts."
purposes:
  - enforce-retention-ttls
exports: [executeRetentionSweeper, queryRetentionSweeper]
calls: []
---

# Capability: Enforce Automated Data Retention TTLs

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeRetentionSweeper`, `queryRetentionSweeper` via `aquila-slices/retention_sweeper/index.ts`.
