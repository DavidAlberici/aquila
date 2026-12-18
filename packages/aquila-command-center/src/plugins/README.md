# Aquila Command Center — Diagram Plugins

The core **CTO Dashboard**, **Purposes**, and **Governance & DB Atlas** views are strictly repository-agnostic. When a specific project wants a custom domain lifecycle, state-machine, or compliance diagram alongside the standard Aquila views, register an `AquilaDiagramPlugin` here.

## Creating a Plugin

1. Create `src/plugins/<plugin-slug>/index.tsx`:

```tsx
import React from 'react';
import type { AquilaDiagramPlugin, AquilaPluginContext } from '../types';

const OrderLifecycleView: React.FC<AquilaPluginContext> = ({
  model,
  onNavigateToSlice,
  onNavigateToPurpose,
}) => {
  return (
    <div className="aq-panel" style={{ padding: 16 }}>
      <h3>Order Lifecycle ({model.meta.repoName})</h3>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="aq-btn" onClick={() => onNavigateToSlice('checkout')}>
          Inspect checkout slice →
        </button>
        <button className="aq-btn" onClick={() => onNavigateToPurpose('complete-checkout')}>
          Inspect purpose →
        </button>
      </div>
    </div>
  );
};

export const orderLifecyclePlugin: AquilaDiagramPlugin = {
  id: 'order-lifecycle',
  tabLabel: 'Order Lifecycle',
  badge: 'PLUGIN',
  description: 'End-to-end order state machine linked to slices and purposes.',
  appliesTo: (model) => model.slices.some((s) => s.slice === 'checkout'),
  Component: OrderLifecycleView,
};
```

2. Add `orderLifecyclePlugin` to `REGISTERED_PLUGINS` in `./registry.ts`.
3. Run `npm run map` (or `node ./bin/aquila-command-center.mjs <target-repo>`) — the CLI detects the new plugin source, recompiles the single-file SPA template, and activates the tab whenever `appliesTo(model)` returns `true`.
