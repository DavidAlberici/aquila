---
capability: execute_delivery_replay
title: "Inspect & Replay Failed Deliveries"
slice: delivery_replay
summary: "Implements inspect & replay failed deliveries inside delivery_replay with strict tenant isolation and idempotent contracts."
purposes:
  - replay-failed-events
exports: [executeDeliveryReplay, queryDeliveryReplay]
calls: []
---

# Capability: Inspect & Replay Failed Deliveries

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeDeliveryReplay`, `queryDeliveryReplay` via `aquila-slices/delivery_replay/index.ts`.
