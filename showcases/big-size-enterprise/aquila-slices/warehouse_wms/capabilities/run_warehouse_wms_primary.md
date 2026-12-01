---
capability: run_warehouse_wms_primary
title: "Track Multi-Warehouse Bin Stock"
slice: warehouse_wms
summary: "Implements track multi-warehouse bin stock inside warehouse_wms with strict tenant isolation and idempotent contracts."
purposes:
  - track-bin-inventory
exports: [runWarehouseWms, getWarehouseWmsStatus]
calls: 
  - slice: barcode_picking
    symbols: [executeBarcodePicking, queryBarcodePicking]
  - slice: carrier_dispatch
    symbols: [getCarrierDispatchStatus]
---

# Capability: Track Multi-Warehouse Bin Stock

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runWarehouseWms`, `getWarehouseWmsStatus` via `aquila-slices/warehouse_wms/index.ts`.
