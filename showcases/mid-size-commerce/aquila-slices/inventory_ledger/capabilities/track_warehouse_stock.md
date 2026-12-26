---
capability: track_warehouse_stock
title: "Query Availability & Atomic Stock Reservations"
slice: inventory_ledger
summary: "Computes net sellable inventory per SKU and performs deadlock-free batch stock reservations with automatic TTL expiration."
use_cases:
  - inspect-product-availability
  - complete-verified-checkout
purposes:
  - real-time-stock
exports: [getAvailableStock, reserveStockBatch, releaseReservation]
calls: []
---

# Capability: Query Availability & Atomic Stock Reservations

## Flow & Payloads
- `getAvailableStock(skus)` returns `Record<sku, { available: number, warehouses: string[] }>` where `available = SUM(on_hand - reserved)`.
- `reserveStockBatch({ orderId, items })` sorts SKUs lexicographically, locks matching `inven_stock_levels` rows, increments `reserved`, and inserts `inven_reservations`.

## Rules & Edge Cases
- Idempotent on `orderId`: re-submitting the same `orderId` returns the existing reservation IDs without double-reserving.

## Interface & Host Glue
- Called exclusively by parent slice `product_catalog`.
