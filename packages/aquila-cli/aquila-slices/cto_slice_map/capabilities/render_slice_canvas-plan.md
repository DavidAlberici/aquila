---
capability: render_slice_canvas
title: "Render Minimalist CTO Slice Map"
slice: cto_slice_map
summary: "Renders a pan/zoom/draggable 1-level React Flow slice canvas with relativistic 3-tier edges, click/right-click Zoom In & See Internals actions, and layout persistence callbacks."
intentions:
  - navigate-architecture-and-governance
  - track-upcoming-agentic-work
exports:
  - CtoSliceMapProps
  - CtoSliceMap
  - RelativeEdgeInput
  - computeRelativeEdgeTiers
calls:
  - slice: slice_inspector
    symbols:
      - SliceInspectorPanel
---

# Capability: Render Minimalist CTO Slice Map (PLAN)

## Flow & Payloads
1. **Scope Filtering (1 Level at a Time):**
   - Maintain `zoomedParent: string | null` (initial `null` = root scope `"root"`).
   - If `zoomedParent === null`: visible slices = `model.slices.filter((s) => s.parent === null)`.
   - If `zoomedParent !== null`: scope key = `"parent:" + zoomedParent`; visible slices = `[parentSlice, ...directChildren]` (where `parentSlice` is subtly styled as the parent anchor so parent/child/sibling arrows remain visible).
   - Render a clean top-left breadcrumb bar (`Root` -> `parent` -> `...`) to navigate back up any level.
   - If `focusedSlice` prop changes to a nested slice, automatically navigate `zoomedParent` to that slice's `parent` and highlight/open it cleanly.
2. **Minimalist Slice Node:**
   - Renders ONLY: thin left/top policy accent bar (`fully-automated` emerald, `migration-gated` amber, `plan-gated` violet, `locked` rose), **Slice Name**, tiny `+N` child indicator (if `children.length > 0`), and clickable sprout badge (if `workStatus.hasUpcoming === true`, colored by `workStatus.topStatus`; click stops propagation and calls `onOpenSliceWork?.(slice.slice)`).
3. **Click & Right-Click Action Menu:**
   - Left-clicking OR right-clicking (`onNodeClick` / `onNodeContextMenu`) a slice node opens a compact anchored popover with:
     - **Zoom In** (shown when `slice.children.length > 0` and `slice.slice !== zoomedParent`) — drills into `"parent:" + slice.slice`.
     - **See Internals** — opens `<SliceInspectorPanel />` (from `slice_inspector`) for that slice.
   - Clicking the canvas background closes the action popover.
4. **Relativistic 3-Tier Connections (`computeRelativeEdgeTiers`):**
   - Aggregate declared `calls` between any two visible slices `A` and `B` into **one edge per slice pair** (recording `aToB` symbols, `bToA` symbols, directional marker `→`, `←`, or `↔`, and total weight `Math.max(1, aToB.length)` + `Math.max(1, bToA.length)` for whichever direction(s) exist).
   - `computeRelativeEdgeTiers(edges: RelativeEdgeInput[]): Record<string, ConnectionTier>`:
     - Let `wMin = min(weights)` and `wMax = max(weights)`.
     - If `edges.length === 0`, return `{}`.
     - If `wMax === wMin`, assign Tier `1` to all edges.
     - Otherwise, let `span = wMax - wMin`:
       - `weight <= wMin + span / 3` -> Tier `1`
       - `weight <= wMin + (2 * span) / 3` -> Tier `2`
       - `weight > wMin + (2 * span) / 3` -> Tier `3`
   - Visual styling (stroke thickness + subtle color deepening):
     - Tier `1`: `strokeWidth: 1.5`, muted slate (`#94a3b8`)
     - Tier `2`: `strokeWidth: 3`, medium indigo-slate (`#64748b` / `#6366f1`)
     - Tier `3`: `strokeWidth: 5`, deeper accent (`#4338ca`)
   - Exact connection count and imported symbol names appear **only** in a clean hover/click edge tooltip, never permanently cluttering the canvas.
5. **Layout Persistence:**
   - Hydrate node positions from `layoutPositions[scopeKey]?.[slice.slice]`, falling back to a clean deterministic auto-layout (grid/hierarchical spacing with parent centered above children when zoomed in).
   - On drag stop (`onNodeDragStop`), emit `onLayoutChange?.(scopeKey, updatedScopePositions)`.

## Rules & Edge Cases
- Never render child slices at root level (`parent !== null` excluded when `zoomedParent === null`).
- Handle empty repos (`0` slices) with a clean empty-state prompt.
- Clicking a child inside `SliceInspectorPanel` (`onSelectSlice`) switches the inspected slice cleanly.

## Interface & Host Glue
```ts
export interface RelativeEdgeInput { id: string; weight: number; }
export function computeRelativeEdgeTiers(edges: RelativeEdgeInput[]): Record<string, ConnectionTier>;
export interface CtoSliceMapProps {
  model: AquilaModel;
  layoutPositions: LayoutPositions;
  focusedSlice?: string | null;
  onLayoutChange?: (scopeKey: string, positions: Record<string, NodePosition>) => void;
  onOpenSliceWork?: (sliceName: string) => void;
}
export function CtoSliceMap(props: CtoSliceMapProps): JSX.Element;
```
