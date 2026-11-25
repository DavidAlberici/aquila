---
slice: queue_board
summary: "4-column CTO-to-CTEO Work Board displaying queued, in-progress, human-in-the-loop, and completed work orders with slice filtering and detail inspection."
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

# Aquila Slice: `queue_board`

## Domain & Intent
Provides the CTO-to-CTEO Work Board displaying live `development-queue/` work orders across four workflow columns (`queue`, `in-progress`, `human-in-the-loop`, `completed`), filterable by target slice (including descendants) and inspectable via a slide-over detail drawer.

## Capabilities
- `browse_work_queue`: Renders the 4-column development-queue kanban board, supports slice-scoped filtering from map sprouts, and opens work order detail drawers.

## Database
None

## Non-Functional Requirements
- **Next.js Portability:** Pure props-in / callbacks-out React component with zero Vite or Node dependencies.
