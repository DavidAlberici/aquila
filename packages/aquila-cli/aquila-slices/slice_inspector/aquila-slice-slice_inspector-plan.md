---
slice: slice_inspector
summary: "React inspector drawer/panel rendering Slice Internals (capabilities, children, policy, calls) and Tech Specifications (DB tables, NFRs, libraries, diagnostics)."
parent: cto_slice_map
children: []
calls: []
libraries:
  - aquila_schema
db_prefix: null
policy:
  preset: fully-automated
  instructions:
    - "Keep React components framework-agnostic (Next.js compatible) with zero Node.js or Vite-specific imports."
---

# Aquila Slice: `slice_inspector` (PLAN)

## Domain & Intent
Provides the slide-over detail inspector for the CTO Screen, enabling architects and developers to inspect a selected slice's capabilities, child slices, family connections, governance policy, database schema, non-functional requirements, referenced Aquila libraries, and governance diagnostics.

## Capabilities
- `inspect_slice_internals`: Displays a slice's summary, governance policy, capabilities, direct children slices, inbound/outbound calls, and active work status.
- `view_tech_specifications`: Displays a slice's DB prefix, structured DB tables/columns, non-functional requirements, linked Aquila libraries, and slice diagnostics.

## Database
None

## Non-Functional Requirements
- **Next.js Portability:** Pure React + Tailwind props-in / callbacks-out components; no Vite `import.meta` or Node built-ins.
- **Safe Markdown Display:** Render markdown prose/tables cleanly without unsafe raw HTML injection (`dangerouslySetInnerHTML` avoided or strictly sanitized).
