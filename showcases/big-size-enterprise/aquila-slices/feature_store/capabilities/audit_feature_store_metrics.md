---
capability: audit_feature_store_metrics
title: "Inspect FeatureStore Telemetry"
slice: feature_store
summary: "Implements inspect featurestore telemetry inside feature_store with strict tenant isolation and idempotent contracts."
purposes:
  - serve-ml-features
exports: [getFeatureStoreMetrics]
calls: []
---

# Capability: Inspect FeatureStore Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getFeatureStoreMetrics` via `aquila-slices/feature_store/index.ts`.
