---
capability: configure_anomaly_detector
title: "Configure AnomalyDetector Rules"
slice: anomaly_detector
summary: "Implements configure anomalydetector rules inside anomaly_detector with strict tenant isolation and idempotent contracts."
purposes:
  - detect-metric-anomalies
exports: [AnomalyDetectorPanel, updateAnomalyDetectorConfig]
calls: []
---

# Capability: Configure AnomalyDetector Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `AnomalyDetectorPanel`, `updateAnomalyDetectorConfig` via `aquila-slices/anomaly_detector/index.ts`.
