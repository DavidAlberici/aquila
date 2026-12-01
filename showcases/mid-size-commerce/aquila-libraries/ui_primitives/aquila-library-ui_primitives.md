---
library: ui_primitives
summary: "Accessible, unopinionated React UI primitives (Button, Modal, DataTable, FormField, Toast) built on top of design_tokens."
scope: frontend
libraries: [design_tokens]
exports: [Button, Card, DataTable, Drawer, FormField, StatusBadge, ToastProvider]
policy:
  preset: fully-automated
  instructions:
    - "Never embed domain copy, currency formatting, or slice API calls inside primitives."
---

# Aquila Library: `ui_primitives`

## Purpose
Provides reusable, keyboard-accessible React building blocks shared across storefront and merchant console slices while keeping business logic strictly outside the component layer.

## Exposed API & Usage
```tsx
import { Button, Card, DataTable, StatusBadge } from '@libraries/ui_primitives';

<Card title="Order Summary">
  <StatusBadge tone="success">Confirmed</StatusBadge>
  <Button variant="primary" loading={isSubmitting}>Pay Now</Button>
</Card>
```

## Non-Functional Requirements
- Full keyboard navigation (WAI-ARIA roles, focus trapping in `Drawer` and modals).
- Storybook visual regression snapshots must pass before merging changes.
