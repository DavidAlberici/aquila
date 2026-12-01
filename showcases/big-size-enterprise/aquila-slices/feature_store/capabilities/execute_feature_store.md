---
capability: execute_feature_store
title: "Serve Low-Latency ML Features"
slice: feature_store
summary: "Implements serve low-latency ml features inside feature_store with strict tenant isolation and idempotent contracts."
purposes:
  - serve-ml-features
exports: [executeFeatureStore, queryFeatureStore]
calls: []
---

# Capability: Serve Low-Latency ML Features

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeFeatureStore`, `queryFeatureStore` via `aquila-slices/feature_store/index.ts`.
