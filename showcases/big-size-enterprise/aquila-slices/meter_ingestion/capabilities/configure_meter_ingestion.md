---
capability: configure_meter_ingestion
title: "Configure MeterIngestion Rules"
slice: meter_ingestion
summary: "Implements configure meteringestion rules inside meter_ingestion with strict tenant isolation and idempotent contracts."
purposes:
  - ingest-usage-events
exports: [MeterIngestionPanel, updateMeterIngestionConfig]
calls: []
---

# Capability: Configure MeterIngestion Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `MeterIngestionPanel`, `updateMeterIngestionConfig` via `aquila-slices/meter_ingestion/index.ts`.
