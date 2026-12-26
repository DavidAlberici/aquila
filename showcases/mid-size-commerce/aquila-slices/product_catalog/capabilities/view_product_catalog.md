---
capability: view_product_catalog
title: "Browse Storefront Catalog & Product Details"
slice: product_catalog
summary: "Renders the filterable catalog grid and product detail pages enriched with real-time stock status and formatted currency prices."
use_cases:
  - inspect-product-availability
exports: [CatalogGridPage, ProductDetailPage, getProductSnapshot]
calls:
  - slice: inventory_ledger
    symbols: [getAvailableStock]
  - slice: search_discovery
    symbols: [queryCatalogSearch]
---

# Capability: Browse Storefront Catalog & Product Details

## Flow & Payloads
1. `CatalogGridPage` forwards query params (`q`, `category`, `minPrice`, `inStock`) to `search_discovery.queryCatalogSearch`.
2. `ProductDetailPage` loads `catal_products` + `catal_variants`, queries `inventory_ledger.getAvailableStock(skuList)`, and formats prices with `money_math`.
3. `getProductSnapshot(skuList)` returns immutable `{ sku, title, unitPriceMinor, currency, active }` payloads for `order_checkout`.

## Rules & Edge Cases
- Archived products return `410 Gone` on `/catalog/:sku` and are excluded from `getProductSnapshot`.
- Displays a "Low Stock — Only N left" badge when available stock is between `1` and `5`.

## Interface & Host Glue
- Mounted in host glue at `/catalog` and `/catalog/:sku`.
- `getProductSnapshot(skus: string[])` is consumed by sibling `order_checkout`.
