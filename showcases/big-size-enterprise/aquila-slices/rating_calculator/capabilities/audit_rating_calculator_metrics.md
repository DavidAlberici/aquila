---
capability: audit_rating_calculator_metrics
title: "Inspect RatingCalculator Telemetry"
slice: rating_calculator
summary: "Implements inspect ratingcalculator telemetry inside rating_calculator with strict tenant isolation and idempotent contracts."
purposes:
  - rate-tiered-usage
exports: [getRatingCalculatorMetrics]
calls: []
---

# Capability: Inspect RatingCalculator Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getRatingCalculatorMetrics` via `aquila-slices/rating_calculator/index.ts`.
