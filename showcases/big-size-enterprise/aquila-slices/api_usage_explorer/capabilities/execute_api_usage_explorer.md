---
capability: execute_api_usage_explorer
title: "Inspect Partner API Error Logs"
slice: api_usage_explorer
summary: "Implements inspect partner api error logs inside api_usage_explorer with strict tenant isolation and idempotent contracts."
purposes:
  - inspect-api-telemetry
exports: [executeApiUsageExplorer, queryApiUsageExplorer]
calls: []
---

# Capability: Inspect Partner API Error Logs

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeApiUsageExplorer`, `queryApiUsageExplorer` via `aquila-slices/api_usage_explorer/index.ts`.
