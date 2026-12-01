---
capability: execute_rating_calculator
title: "Calculate Tiered Usage Pricing"
slice: rating_calculator
summary: "Implements calculate tiered usage pricing inside rating_calculator with strict tenant isolation and idempotent contracts."
purposes:
  - rate-tiered-usage
exports: [executeRatingCalculator, queryRatingCalculator]
calls: []
---

# Capability: Calculate Tiered Usage Pricing

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeRatingCalculator`, `queryRatingCalculator` via `aquila-slices/rating_calculator/index.ts`.
