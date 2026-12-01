---
capability: configure_carrier_dispatch
title: "Configure CarrierDispatch Rules"
slice: carrier_dispatch
summary: "Implements configure carrierdispatch rules inside carrier_dispatch with strict tenant isolation and idempotent contracts."
purposes:
  - dispatch-freight-loads
exports: [CarrierDispatchPanel, updateCarrierDispatchConfig]
calls: []
---

# Capability: Configure CarrierDispatch Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `CarrierDispatchPanel`, `updateCarrierDispatchConfig` via `aquila-slices/carrier_dispatch/index.ts`.
