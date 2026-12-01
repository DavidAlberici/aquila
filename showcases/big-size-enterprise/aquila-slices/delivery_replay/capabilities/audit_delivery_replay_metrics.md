---
capability: audit_delivery_replay_metrics
title: "Inspect DeliveryReplay Telemetry"
slice: delivery_replay
summary: "Implements inspect deliveryreplay telemetry inside delivery_replay with strict tenant isolation and idempotent contracts."
purposes:
  - replay-failed-events
exports: [getDeliveryReplayMetrics]
calls: []
---

# Capability: Inspect DeliveryReplay Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getDeliveryReplayMetrics` via `aquila-slices/delivery_replay/index.ts`.
