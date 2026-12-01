---
library: design_tokens
summary: "Canonical NovaCart design tokens (color palettes, typography scale, spacing, radii, and elevation variables) for light and dark themes."
scope: frontend
libraries: []
exports: [themeTokens, cssVariables, breakpoints]
policy:
  preset: fully-automated
  instructions:
    - "All contrast ratios must meet WCAG 2.1 AA (4.5:1 normal text, 3:1 large text)."
---

# Aquila Library: `design_tokens`

## Purpose
Centralizes brand-agnostic semantic tokens (`--nc-bg-surface`, `--nc-fg-primary`, `--nc-accent-brand`) so UI primitives and slice screens stay visually cohesive without hardcoding hex values.

## Exposed API & Usage
```ts
import { themeTokens, cssVariables, breakpoints } from '@libraries/design_tokens';

const padding = themeTokens.spacing[4]; // '16px'
```
- `themeTokens`: Typed JS dictionary of semantic color, spacing, and typography tokens.
- `cssVariables`: Injects `:root` and `[data-theme="dark"]` CSS custom properties.
- `breakpoints`: Responsive media query thresholds (`sm`, `md`, `lg`, `xl`).

## Non-Functional Requirements
- Zero runtime dependencies; tree-shakable ESM output under 4 KB gzipped.
- Deterministic token naming aligned with Figma Tokens Studio exports.
