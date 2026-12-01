---
capability: audit_api_usage_explorer_metrics
title: "Inspect ApiUsageExplorer Telemetry"
slice: api_usage_explorer
summary: "Implements inspect apiusageexplorer telemetry inside api_usage_explorer with strict tenant isolation and idempotent contracts."
purposes:
  - inspect-api-telemetry
exports: [getApiUsageExplorerMetrics]
calls: []
---

# Capability: Inspect ApiUsageExplorer Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getApiUsageExplorerMetrics` via `aquila-slices/api_usage_explorer/index.ts`.
