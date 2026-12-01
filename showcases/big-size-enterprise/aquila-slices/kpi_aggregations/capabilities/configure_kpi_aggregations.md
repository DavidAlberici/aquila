---
capability: configure_kpi_aggregations
title: "Configure KpiAggregations Rules"
slice: kpi_aggregations
summary: "Implements configure kpiaggregations rules inside kpi_aggregations with strict tenant isolation and idempotent contracts."
purposes:
  - visualize-live-kpis
exports: [KpiAggregationsPanel, updateKpiAggregationsConfig]
calls: []
---

# Capability: Configure KpiAggregations Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `KpiAggregationsPanel`, `updateKpiAggregationsConfig` via `aquila-slices/kpi_aggregations/index.ts`.
