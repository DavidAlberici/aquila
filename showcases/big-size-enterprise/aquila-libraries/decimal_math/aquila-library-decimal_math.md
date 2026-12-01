---
library: decimal_math
summary: "Arbitrary-precision decimal and minor-unit financial arithmetic utilities."
scope: universal
libraries: []
exports: [Decimal, allocateMinorUnits, formatMoney]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `decimal_math`

## Purpose
Arbitrary-precision decimal and minor-unit financial arithmetic utilities.

## Exposed API & Usage
Exports: `Decimal`, `allocateMinorUnits`, `formatMoney`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
