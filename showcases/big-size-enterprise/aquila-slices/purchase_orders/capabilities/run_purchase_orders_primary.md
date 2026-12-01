---
capability: run_purchase_orders_primary
title: "Approve & Issue Purchase Orders"
slice: purchase_orders
summary: "Implements approve & issue purchase orders inside purchase_orders with strict tenant isolation and idempotent contracts."
purposes:
  - create-purchase-orders
exports: [runPurchaseOrders, getPurchaseOrdersStatus]
calls: 
  - slice: vendor_catalogs
    symbols: [executeVendorCatalogs, queryVendorCatalogs]
  - slice: warehouse_wms
    symbols: [getWarehouseWmsStatus]
---

# Capability: Approve & Issue Purchase Orders

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runPurchaseOrders`, `getPurchaseOrdersStatus` via `aquila-slices/purchase_orders/index.ts`.
