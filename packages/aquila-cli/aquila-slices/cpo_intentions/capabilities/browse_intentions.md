---
capability: browse_intentions
title: "Browse Product Intentions & Features"
slice: cpo_intentions
summary: "Renders a clean, minimalist CPO view of product intentions with immediately visible enabling features, search filtering, and CTO Slice Map links."
intentions:
  - explore-product-intentions
exports:
  - CpoIntentionsScreenProps
  - CpoIntentionsScreen
calls: []
---

# Capability: `browse_intentions`

## Flow & Payloads
- **Clean Page Header & Search Row:** Centered container (`mx-auto w-full max-w-5xl px-6 py-8 text-slate-900`) with `Product Intentions` (`text-xl font-semibold tracking-tight text-slate-900`), subtitle `"High-level product outcomes and the features that deliver them."`, optional quiet inline count (`text-xs text-slate-400`), and search input (`aria-label="Search intentions"`, hidden when `model.intentions.length === 0`) filtering case-insensitively across `entry.title`, `entry.summary`, `entry.id`, `enablingSlices[].slice`, and resolved capability `title`, `summary`, and `capability` slug.
- **Quiet Product Vision Note:** When `model.meta.intentionsVisionMarkdown.trim()` is non-empty, renders a calm light callout (`role="region"`, `aria-label="Product Vision"`) with a subtle `Vision` overline and clean inline markdown support (`**bold**`, `` `code` ``, and bullet items).
- **Minimalist Feature-First Intention Cards:** Renders each `IntentionEntry` as a clean white card (`<article data-testid={"intention-card-" + entry.id}>`, `rounded-xl border border-slate-200 bg-white p-5 sm:p-6`) with `entry.title`, optional `Derived` badge only when `entry.source === 'derived'`, `entry.summary`, and an immediately visible features list (`divide-y divide-slate-100`) below a subtle hairline (`mt-4 border-t border-slate-100 pt-3`).
- Each feature row shows resolved `cap.title` + `cap.summary` on the left (falling back to the capability slug if unresolved) and a subtle clickable slice link button (`${sliceName} ↗`) invoking `onOpenSliceInMap?.(sliceName)` on the right.

## Rules & Edge Cases
- Uses clear outcome-first product copy free of opaque-box jargon anywhere in UI text or slice/capability contracts.
- Displays a quiet muted line (`"No enabling features mapped to this intention yet."`) if an intention has no mapped capabilities.
- Displays a clean light empty state (`role="region"`, `aria-label="No intentions available"`) when `model.intentions.length === 0`, mentioning `aquila-intentions.md` and capability `intentions` frontmatter.
- Displays a clean light no-match state (`role="region"`, `aria-label="No matching intentions"`) with a `"Reset search"` button when a search query matches zero intentions.

## Interface & Host Glue
```ts
export interface CpoIntentionsScreenProps {
  model: AquilaModel;
  onOpenSliceInMap?: (sliceName: string) => void;
}

export function CpoIntentionsScreen(props: CpoIntentionsScreenProps): React.JSX.Element;
```
