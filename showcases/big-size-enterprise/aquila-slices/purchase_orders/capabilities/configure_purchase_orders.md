---
capability: configure_purchase_orders
title: "Configure PurchaseOrders Rules"
slice: purchase_orders
summary: "Implements configure purchaseorders rules inside purchase_orders with strict tenant isolation and idempotent contracts."
purposes:
  - create-purchase-orders
exports: [PurchaseOrdersPanel, updatePurchaseOrdersConfig]
calls: []
---

# Capability: Configure PurchaseOrders Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `PurchaseOrdersPanel`, `updatePurchaseOrdersConfig` via `aquila-slices/purchase_orders/index.ts`.
