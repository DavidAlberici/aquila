---
library: design_system
summary: "Enterprise color, spacing, and typography design tokens for light and dark consoles."
scope: frontend
libraries: []
exports: [tokens, ThemeProvider, cssVars]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `design_system`

## Purpose
Enterprise color, spacing, and typography design tokens for light and dark consoles.

## Exposed API & Usage
Exports: `tokens`, `ThemeProvider`, `cssVars`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
