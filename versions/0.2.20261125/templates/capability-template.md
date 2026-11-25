---
capability: <capability_slug>          # required; snake_case, matches filename <capability_slug>.md
title: "<Capability Title>"            # required; human-readable title (CPO Screen & Slice Internals)
slice: <slice_name>                    # required; owning <slice_name>
summary: "<Up to 300 chars describing what this capability does.>"
intentions:                            # required; 1..many kebab-case product intention slugs (CPO Screen)
  - <intention-slug>
exports: []                            # required; public symbols exported via slice index.ts, or [] if internal-only
calls: []                              # optional (default []); subset of slice calls / child delegations used here:
                                       #   - slice: <target_slice_name>
                                       #     symbols: [<ExportedSymbol>, ...]
---

# Capability: <Capability Title>

## Flow & Payloads
<!-- Input/triggers, DTO shapes, validation rules, step-by-step intentional logic right above code, outputs/side effects, optional Mermaid diagrams. -->

## Rules & Edge Cases
<!-- Business constraints, error handling, retries, caching, or "None." -->

## Interface & Host Glue
<!-- Detailed signatures/props for `exports` in `aquila-slices/<slice_name>/index.ts` and host `app/` glue notes (routes, auth guards, crons), or "None." -->
