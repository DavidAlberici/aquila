---
slice: cpo_intentions
summary: "Minimalist CPO screen presenting product intentions and clearly displaying the user-facing features and slices that deliver each outcome."
parent: null
children: []
calls: []
libraries:
  - aquila_schema
db_prefix: null
policy:
  preset: fully-automated
  instructions:
    - "Use a clean, light minimalist palette (white cards, subtle slate-200 borders, slate-900/600 typography on slate-50) matching the host shell; never render dark/black-box containers or 'black-box' UI copy."
    - "Keep user-facing features (capabilities) immediately visible under each intention without hiding them behind collapsed accordions."
    - "Keep React components framework-agnostic (Next.js compatible) with zero Node.js or Vite-specific imports."
---

# Aquila Slice: `cpo_intentions`

## Domain & Intent
Provides the CPO Screen presenting high-level product intentions (`aquila-intentions.md` catalog and derived capability intentions) from an external product perspective and clearly surfacing the user-facing features (capabilities) and slices that deliver each outcome.

## Capabilities
- `browse_intentions`: Renders a clean, minimalist CPO view of product intentions with immediately visible enabling features, search filtering, and CTO Slice Map links.

## Database
None

## Non-Functional Requirements
- **Light Minimalist Design:** Uses crisp light surfaces (`bg-white`, `border-slate-200`, `text-slate-900`) seamless with the `bg-slate-50` host layout; avoids badge noise, nested box-in-box clutter, dark containers, and literal "black-box" terminology.
- **Immediate Feature Scannability:** Enabling capabilities (features) are rendered visibly inside each intention card on initial load without requiring accordion expansion.
- **Next.js Portability:** Pure props-in / callbacks-out React component with zero Vite or Node dependencies.
