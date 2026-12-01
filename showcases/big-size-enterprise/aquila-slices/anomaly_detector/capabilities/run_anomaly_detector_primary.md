---
capability: run_anomaly_detector_primary
title: "Detect Real-Time Metric Anomalies"
slice: anomaly_detector
summary: "Implements detect real-time metric anomalies inside anomaly_detector with strict tenant isolation and idempotent contracts."
purposes:
  - detect-metric-anomalies
exports: [runAnomalyDetector, getAnomalyDetectorStatus]
calls: 
  - slice: alert_routing
    symbols: [executeAlertRouting, queryAlertRouting]
---

# Capability: Detect Real-Time Metric Anomalies

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runAnomalyDetector`, `getAnomalyDetectorStatus` via `aquila-slices/anomaly_detector/index.ts`.
