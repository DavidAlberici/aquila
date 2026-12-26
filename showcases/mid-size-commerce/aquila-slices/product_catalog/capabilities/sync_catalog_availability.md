---
capability: sync_catalog_availability
title: "Reserve Order Stock & Publish Catalog Updates"
slice: product_catalog
summary: "Exposes a clean parent facade for checkout stock reservations and synchronizes product mutations to the search index."
use_cases:
  - publish-catalog-updates
purposes:
  - real-time-stock
exports: [reserveOrderItems, publishProductUpdate]
calls:
  - slice: inventory_ledger
    symbols: [reserveStockBatch]
  - slice: search_discovery
    symbols: [indexProductDocument]
---

# Capability: Reserve Order Stock & Publish Catalog Updates

## Flow & Payloads
- `reserveOrderItems({ orderId, items })` verifies all SKUs are `published` in `catal_variants`, then delegates atomic locking to `inventory_ledger.reserveStockBatch`.
- `publishProductUpdate(productId)` pushes an updated denormalized document to `search_discovery.indexProductDocument`.

## Rules & Edge Cases
- If any SKU in `reserveOrderItems` is discontinued or out of stock, the entire batch fails atomically with `INSUFFICIENT_STOCK`.

## Interface & Host Glue
- `reserveOrderItems` is imported by sibling `order_checkout` during atomic order placement.
