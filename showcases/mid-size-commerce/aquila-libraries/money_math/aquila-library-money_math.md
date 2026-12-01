---
library: money_math
summary: "Integer minor-unit currency arithmetic, banker's rounding, multi-currency formatting, and tax-inclusive/exclusive calculation utilities."
scope: universal
libraries: []
exports: [Money, addMoney, allocateRatio, formatCurrency, computeTax]
policy:
  preset: fully-automated
  instructions:
    - "Never use IEEE-754 floating-point arithmetic for monetary totals; operate strictly in integer minor units (cents)."
---

# Aquila Library: `money_math`

## Purpose
Eliminates floating-point rounding drift across cart subtotals, percentage coupons, split shipments, tax calculation, and ledger entries.

## Exposed API & Usage
```ts
import { Money, allocateRatio, formatCurrency } from '@libraries/money_math';

const total = Money.ofMinor(10000, 'EUR'); // EUR 100.00
const split = allocateRatio(total, [1, 1, 1]); // [3334, 3333, 3333]
const label = formatCurrency(total, 'en-IE'); // "€100.00"
```

## Non-Functional Requirements
- 100% unit test coverage including zero-decimal currencies (`JPY`, `KRW`) and 3-decimal currencies (`KWD`).
- Pure immutable value objects with zero I/O or external dependencies.
