---
capability: inspect_slice_internals
title: "Inspect Slice Internals"
slice: slice_inspector
summary: "Displays a slice's summary, governance policy, capabilities, direct children slices, inbound/outbound calls, and active work status."
intentions:
  - navigate-architecture-and-governance
exports:
  - SliceInspectorPanelProps
  - SliceInspectorPanel
calls: []
---

# Capability: Inspect Slice Internals (PLAN)

## Flow & Payloads
- Renders a slide-over panel / detail view with two top tabs: **Slice Internals** (default) and **Tech Specifications** (delegated internally to `TechSpecificationsView`).
- Header shows slice name, `policy.preset` badge + `policy.instructions`, parent link (if non-null), optional sprout button (`onOpenSliceWork`) when `slice.workStatus.hasUpcoming`, and close button (`onClose`).
- Body lists:
  - **Domain & Summary** (`slice.summary` + `slice.domainMarkdown`).
  - **Capabilities** (expandable cards showing `title`, `summary`, linked `intentions`, `exports`, `calls`, and `flowMarkdown` / `rulesMarkdown` / `interfaceMarkdown`).
  - **Children Slices** (direct children with click callback `onSelectSlice`).
  - **Family Connections** (outbound `calls` and `inboundCalls` with imported symbols and relation badge: `parent`, `child`, `sibling`).

## Rules & Edge Cases
- Gracefully displays empty states when a slice has 0 capabilities, 0 children, or 0 calls.
- Pressing `Escape` invokes `onClose`.

## Interface & Host Glue
```ts
export interface SliceInspectorPanelProps {
  slice: SliceNode;
  allSlices: SliceNode[];
  libraries: LibrarySpec[];
  diagnostics: Diagnostic[];
  initialTab?: 'internals' | 'tech-specs';
  onClose: () => void;
  onSelectSlice?: (sliceName: string) => void;
  onOpenSliceWork?: (sliceName: string) => void;
}
export function SliceInspectorPanel(props: SliceInspectorPanelProps): JSX.Element;
```
