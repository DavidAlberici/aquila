---
capability: run_forecast_models_primary
title: "Run Rolling Demand Forecasts"
slice: forecast_models
summary: "Implements run rolling demand forecasts inside forecast_models with strict tenant isolation and idempotent contracts."
purposes:
  - run-demand-forecasts
exports: [runForecastModels, getForecastModelsStatus]
calls: 
  - slice: feature_store
    symbols: [executeFeatureStore, queryFeatureStore]
  - slice: anomaly_detector
    symbols: [getAnomalyDetectorStatus]
---

# Capability: Run Rolling Demand Forecasts

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runForecastModels`, `getForecastModelsStatus` via `aquila-slices/forecast_models/index.ts`.
