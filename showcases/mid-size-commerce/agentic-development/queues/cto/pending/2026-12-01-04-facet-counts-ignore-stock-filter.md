---
id: "2026-12-01-04-facet-counts-ignore-stock-filter"
from: "persona-qa"
to: "cto"
type: "bug-report"
thread_id: "2026-11-28-faceted-search"
turn: 4
max_turns: 5
related_purposes: ["search-products"]
related_use_cases: ["filter-products-by-facets"]
created_at: "2026-12-01T06:45:00Z"
---

# Bug Report: Facet Counts Ignore the "In Stock" Filter

## Message
**Persona:** `guest-shopper`.

**Failed acceptance bullet:** "Facet counts update alongside matching results in under 200ms."

**Steps to reproduce:**
1. Search for `trail shoes`.
2. Enable the **In stock only** filter.

**Expected:** category and size facet counts shrink to match the 12 visible results. **Actual:** facets still show 47 items (including sold-out sizes); clicking a size facet returns zero results.

## Resolution
