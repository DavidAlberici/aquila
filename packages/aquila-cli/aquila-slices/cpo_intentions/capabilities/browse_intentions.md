---
capability: browse_intentions
title: "Browse Product Intentions"
slice: cpo_intentions
summary: "Renders the CPO black-box intentions list with search filtering and expandable slice/capability traceability links."
intentions:
  - explore-product-intentions
exports:
  - CpoIntentionsScreenProps
  - CpoIntentionsScreen
calls: []
---

# Capability: `browse_intentions`

## Flow & Payloads
- Optionally displays the repository's `meta.intentionsVisionMarkdown` banner at the top when present.
- Provides a clean search input filtering intentions by `title`, `id`, `summary`, or enabling slice name (case-insensitive).
- Renders each `IntentionEntry` as a clean card showing `title`, `summary`, `id` slug, `source` badge (`catalog` vs `derived`), and expandable list of enabling slices + capabilities (resolving capability title/summary from `model.slices`).
- Clicking an enabling slice invokes `onOpenSliceInMap?.(sliceName)` so the user can jump straight into the CTO Slice Map.

## Rules & Edge Cases
- Displays a clear empty state if a repository has neither `aquila-intentions.md` nor capabilities declaring intentions.
- Handles derived intentions gracefully even when `aquila-intentions.md` is absent.
- Displays a clear no-match state with a reset control when a search query filters out all intentions.

## Interface & Host Glue
```ts
export interface CpoIntentionsScreenProps {
  model: AquilaModel;
  onOpenSliceInMap?: (sliceName: string) => void;
}

export function CpoIntentionsScreen(props: CpoIntentionsScreenProps): React.JSX.Element;
```
