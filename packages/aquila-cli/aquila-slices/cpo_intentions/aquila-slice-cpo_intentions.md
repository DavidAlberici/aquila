---
slice: cpo_intentions
summary: "Black-box CPO screen displaying product intentions and tracing which slices and capabilities enable each user outcome."
parent: null
children: []
calls: []
libraries:
  - aquila_schema
db_prefix: null
policy:
  preset: fully-automated
  instructions:
    - "Keep React components minimalist and framework-agnostic (Next.js compatible) with zero Node.js or Vite-specific imports."
---

# Aquila Slice: `cpo_intentions`

## Domain & Intent
Provides the CPO Screen viewing the software as a black box of high-level product intentions (`aquila-intentions.md` catalog and derived capability intentions) and tracing which slices and capabilities enable each user outcome.

## Capabilities
- `browse_intentions`: Renders the CPO black-box intentions list with search filtering and expandable slice/capability traceability links.

## Database
None

## Non-Functional Requirements
- **Next.js Portability:** Pure props-in / callbacks-out React component with zero Vite or Node dependencies.
