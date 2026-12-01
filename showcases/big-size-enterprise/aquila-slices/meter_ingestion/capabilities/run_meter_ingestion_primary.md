---
capability: run_meter_ingestion_primary
title: "Ingest High-Volume Usage Events"
slice: meter_ingestion
summary: "Implements ingest high-volume usage events inside meter_ingestion with strict tenant isolation and idempotent contracts."
purposes:
  - ingest-usage-events
exports: [runMeterIngestion, getMeterIngestionStatus]
calls: 
  - slice: rating_calculator
    symbols: [executeRatingCalculator, queryRatingCalculator]
  - slice: subscription_plans
    symbols: [getSubscriptionPlansStatus]
---

# Capability: Ingest High-Volume Usage Events

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runMeterIngestion`, `getMeterIngestionStatus` via `aquila-slices/meter_ingestion/index.ts`.
