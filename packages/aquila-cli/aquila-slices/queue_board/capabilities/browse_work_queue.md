---
capability: browse_work_queue
title: "Browse CTO-to-CTEO Work Board"
slice: queue_board
summary: "Renders the 4-column development-queue kanban board, supports slice-scoped filtering from map sprouts, and opens work order detail drawers."
intentions:
  - track-upcoming-agentic-work
exports:
  - QueueBoardScreenProps
  - QueueBoardScreen
calls: []
---

# Capability: `browse_work_queue`

## Flow & Payloads
- When `sliceFilter` is active, displays a prominent filter pill (`Filtered by slice: <sliceFilter>`) with a clear button (`onClearSliceFilter`), filtering work orders to those targeting `sliceFilter` OR any of its descendant slices (resolved from `model.slices`).
- Renders 4 columns in workflow order:
  1. **Queue** (`queue`)
  2. **In Progress** (`in-progress`)
  3. **Human-in-the-Loop** (`human-in-the-loop`, visually highlighting `[APPROVAL_NEEDED]` and `[ERROR]` gate tags)
  4. **Completed** (`completed`)
- Each card stays clean and scannable: work order title, ID, gate tag badge (if any), `Depends On` indicator (if any), and clickable `targetSlices` chips (`onOpenSliceInMap`).
- Clicking a card opens a slide-over detail drawer showing `objectiveMarkdown`, `specsMarkdown`, `glueMarkdown`, `decisionsMarkdown`, `receiptMarkdown`, and `resumeBranch`.

## Rules & Edge Cases
- If `model.queue.hasQueueDir` is `false`, renders a clean informational empty state explaining how `agentic-development/development-queue/` integrates with `aquila-cto` / `aquila-cteo`.
- Pressing `Escape` closes the detail drawer.

## Interface & Host Glue
```ts
export interface QueueBoardScreenProps {
  model: AquilaModel;
  sliceFilter?: string | null;
  onClearSliceFilter?: () => void;
  onOpenSliceInMap?: (sliceName: string) => void;
}

export function QueueBoardScreen(props: QueueBoardScreenProps): JSX.Element;
```
