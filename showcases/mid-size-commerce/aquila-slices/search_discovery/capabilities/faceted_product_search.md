---
capability: faceted_product_search
title: "Instant Full-Text & Faceted Catalog Search"
slice: search_discovery
summary: "Provides typo-tolerant keyword search, facet counting, document indexing, and the interactive storefront filter bar."
use_cases:
  - filter-products-by-facets
exports: [queryCatalogSearch, indexProductDocument, SearchFilterBar]
calls: []
---

# Capability: Instant Full-Text & Faceted Catalog Search

## Flow & Payloads
- `queryCatalogSearch({ q, facets, sort, page, pageSize })` -> `{ hits: ProductHit[], facetCounts, totalHits, processingMs }`.
- `indexProductDocument(doc)` upserts a denormalized product document into the `products_v2` index.

## Rules & Edge Cases
- Queries longer than 128 characters are truncated safely before forwarding to the search engine.
- Out-of-stock items are down-ranked by default unless `includeOutOfStock: true` is passed.

## Interface & Host Glue
- Exported to parent `product_catalog` for storefront grid rendering and catalog publish hooks.
