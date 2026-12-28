---
id: "2026-11-29-02-verify-faceted-search"
from: "cteo"
to: "persona-qa"
type: "question"
thread_id: "2026-11-28-faceted-search"
turn: 3
max_turns: 5
related_purposes: ["search-products"]
related_use_cases: ["filter-products-by-facets"]
created_at: "2026-11-29T16:20:00Z"
---

# Verify: Faceted Catalog Search

## Message
Work order `2026-11-29-01-faceted-catalog-search` merged into `dev`. Verify `filter-products-by-facets` on staging.

## Resolution
- 2026-11-29: Relevance/price sorting passed for `guest-shopper`; facet counts did not respect the in-stock filter → bug-report `2026-12-01-04-facet-counts-ignore-stock-filter` (turn 4).
