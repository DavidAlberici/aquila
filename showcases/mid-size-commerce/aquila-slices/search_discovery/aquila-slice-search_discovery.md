---
slice: search_discovery
summary: "Stateless child slice of product_catalog wrapping full-text search indexing, synonym expansion, and faceted storefront filtering."
parent: product_catalog
children: []
calls: []
libraries: [observability_kit, ui_primitives]
db_prefix: null
policy:
  preset: fully-automated
  instructions:
    - "Stateless slice: store search indices in the external search engine only; never introduce SQL tables."
---

# Aquila Slice: `search_discovery`

## Domain & Intent
Encapsulates Meilisearch/OpenSearch query construction, typo tolerance, facet aggregations (brand, price range, color), and the reusable `SearchFilterBar` component.

## Capabilities
- **Faceted Product Search** (`capabilities/faceted_product_search.md`) — Executes instant search queries, updates documents, and renders facet filters.

## Database
None — stateless search adapter backed by managed Meilisearch cluster.

## Non-Functional Requirements
- **Latency:** Search API responses must complete within `60ms` p95.
- **Resilience:** Circuit breaker falls back to empty suggestions with graceful degradation banner if the search cluster is unreachable.
