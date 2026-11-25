---
slice: cto_slice_map
summary: "Minimalist Miro-lite React Flow canvas showing one slice hierarchy level at a time with relativistic 3-tier connection weights, zoom-in navigation, and sprouts."
parent: null
children:
  - slice_inspector
calls:
  - slice: slice_inspector
    symbols:
      - SliceInspectorPanel
libraries:
  - aquila_schema
db_prefix: null
policy:
  preset: fully-automated
  instructions:
    - "Keep canvas slice nodes strictly minimalist: Slice Name, subtle policy accent bar, tiny +N child pill if parent, and clickable sprout badge if active work. Never show capability counts, intention counts, summaries, or DB/NFR details on canvas cards. Keep React components framework-agnostic (Next.js compatible)."
---

# Aquila Slice: `cto_slice_map` (PLAN)

## Domain & Intent
Provides the CTO Screen interactive Miro-lite architecture canvas displaying one hierarchy level of Aquila slices at a time, with relativistic 3-tier family connection weights, click/right-click Zoom In & See Internals actions, clickable sprout indicators, and persisted per-scope node layout callbacks.

## Capabilities
- `render_slice_canvas`: Renders a pan/zoom/draggable 1-level React Flow slice canvas with relativistic 3-tier edges, click/right-click Zoom In & See Internals actions, and layout persistence callbacks.

## Database
None

## Non-Functional Requirements
- **Strict Canvas Minimalism:** Slice cards on the map must only render Slice Name, a thin policy color accent bar, a tiny `+N` child pill (only when `children.length > 0`), and a clickable sprout badge (only when `workStatus.hasUpcoming === true`).
- **1-Level-at-a-Time Focus:** Root view renders ONLY root slices (`parent === null`). Child slices (e.g., `slice_inspector`) are hidden at root level and appear only when zoomed into their parent slice.
- **Next.js Portability:** Pure React + `@xyflow/react` + Tailwind; no Vite globals or Node built-ins.
