---
capability: run_carrier_dispatch_primary
title: "Dispatch Multi-Modal Freight Loads"
slice: carrier_dispatch
summary: "Implements dispatch multi-modal freight loads inside carrier_dispatch with strict tenant isolation and idempotent contracts."
purposes:
  - dispatch-freight-loads
exports: [runCarrierDispatch, getCarrierDispatchStatus]
calls: 
  - slice: customs_manifests
    symbols: [executeCustomsManifests, queryCustomsManifests]
---

# Capability: Dispatch Multi-Modal Freight Loads

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runCarrierDispatch`, `getCarrierDispatchStatus` via `aquila-slices/carrier_dispatch/index.ts`.
