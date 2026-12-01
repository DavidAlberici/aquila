---
capability: configure_forecast_models
title: "Configure ForecastModels Rules"
slice: forecast_models
summary: "Implements configure forecastmodels rules inside forecast_models with strict tenant isolation and idempotent contracts."
purposes:
  - run-demand-forecasts
exports: [ForecastModelsPanel, updateForecastModelsConfig]
calls: []
---

# Capability: Configure ForecastModels Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `ForecastModelsPanel`, `updateForecastModelsConfig` via `aquila-slices/forecast_models/index.ts`.
