---
capability: manage_analytics_hub_console
title: "AnalyticsHub Console & Overview"
slice: analytics_hub
summary: "Implements analyticshub console & overview inside analytics_hub with strict tenant isolation and idempotent contracts."
purposes:
  - visualize-live-kpis
exports: [AnalyticsHubPage, getAnalyticsHubSummary]
calls: 
  - slice: kpi_aggregations
    symbols: [runKpiAggregations, getKpiAggregationsStatus]
  - slice: forecast_models
    symbols: [runForecastModels, getForecastModelsStatus]
  - slice: anomaly_detector
    symbols: [runAnomalyDetector, getAnomalyDetectorStatus]
  - slice: tenant_control
    symbols: [getTenantControlSummary]
  - slice: billing_engine
    symbols: [getBillingEngineSummary]
  - slice: supply_orchestrator
    symbols: [getSupplyOrchestratorSummary]
---

# Capability: AnalyticsHub Console & Overview

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/analytics` and exports `AnalyticsHubPage`, `getAnalyticsHubSummary`.
