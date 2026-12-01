---
capability: run_kpi_aggregations_primary
title: "Visualize Live Operational KPIs"
slice: kpi_aggregations
summary: "Implements visualize live operational kpis inside kpi_aggregations with strict tenant isolation and idempotent contracts."
purposes:
  - visualize-live-kpis
exports: [runKpiAggregations, getKpiAggregationsStatus]
calls: 
  - slice: report_scheduler
    symbols: [executeReportScheduler, queryReportScheduler]
  - slice: forecast_models
    symbols: [getForecastModelsStatus]
---

# Capability: Visualize Live Operational KPIs

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runKpiAggregations`, `getKpiAggregationsStatus` via `aquila-slices/kpi_aggregations/index.ts`.
