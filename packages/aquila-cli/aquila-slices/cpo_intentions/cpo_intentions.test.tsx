// @vitest-environment jsdom
// @aquila-slice cpo_intentions

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  AquilaModel,
  IntentionEntry,
  SliceNode,
} from '../../aquila-libraries/aquila_schema/index.js';
import { CpoIntentionsScreen } from './index.js';

afterEach(() => {
  cleanup();
});

function makeSlice(overrides: Partial<SliceNode> = {}): SliceNode {
  return {
    slice: 'cto_slice_map',
    folder: 'aquila-slices/cto_slice_map',
    filePath: 'aquila-slices/cto_slice_map/aquila-slice-cto_slice_map.md',
    summary: 'Interactive slice map canvas for inspecting slice hierarchy.',
    parent: null,
    children: [],
    calls: [],
    libraries: ['aquila_schema'],
    db_prefix: null,
    policy: {
      preset: 'fully-automated',
      instructions: [],
    },
    isPlanOnly: false,
    activePlans: [],
    exports: ['CtoSliceMap'],
    inboundCalls: [],
    capabilities: [
      {
        capability: 'render_slice_graph',
        title: 'Render Slice Graph',
        slice: 'cto_slice_map',
        summary: 'Visualizes parent-child and call edges across slices.',
        intentions: ['explore-architecture'],
        exports: ['CtoSliceMap'],
        calls: [],
        isPlanOnly: false,
        filePath: 'aquila-slices/cto_slice_map/capabilities/render_slice_graph.md',
        flowMarkdown: '',
        rulesMarkdown: '',
        interfaceMarkdown: '',
      },
    ],
    domainMarkdown: '',
    capabilitiesMarkdown: '',
    databaseMarkdown: '',
    dbTables: [],
    nfrMarkdown: '',
    nfrItems: [],
    workStatus: {
      hasUpcoming: false,
      topStatus: null,
      directCount: 0,
      descendantCount: 0,
      totalActiveCount: 0,
      directOrderIds: [],
      descendantOrderIds: [],
      hasDirectPlan: false,
      descendantPlanSlices: [],
    },
    ...overrides,
  };
}

function makeModel(overrides: {
  intentions?: IntentionEntry[];
  slices?: SliceNode[];
  hasIntentionsCatalog?: boolean;
  intentionsVisionMarkdown?: string;
} = {}): AquilaModel {
  const intentions = overrides.intentions ?? [
    {
      id: 'explore-architecture',
      title: 'Explore System Architecture',
      summary: 'Understand how slices collaborate and trace boundaries.',
      source: 'catalog',
      capabilityCount: 2,
      enablingSlices: [
        {
          slice: 'cto_slice_map',
          capabilities: ['render_slice_graph'],
        },
        {
          slice: 'slice_inspector',
          capabilities: ['inspect_slice_internals'],
        },
      ],
    },
    {
      id: 'track-agent-queue',
      title: 'Monitor Agentic Queue',
      summary: 'Follow autonomous CTEO work orders from queue to completion.',
      source: 'derived',
      capabilityCount: 1,
      enablingSlices: [
        {
          slice: 'work_queue',
          capabilities: ['browse_work_orders'],
        },
      ],
    },
  ];

  const slices = overrides.slices ?? [
    makeSlice(),
    makeSlice({
      slice: 'slice_inspector',
      summary: 'Deep-dive inspector panel for slice internals and specs.',
      capabilities: [
        {
          capability: 'inspect_slice_internals',
          title: 'Inspect Slice Internals',
          slice: 'slice_inspector',
          summary: 'Shows capabilities, calls, libraries, and policy rules.',
          intentions: ['explore-architecture'],
          exports: ['SliceInspectorPanel'],
          calls: [],
          isPlanOnly: false,
          filePath: 'aquila-slices/slice_inspector/capabilities/inspect_slice_internals.md',
          flowMarkdown: '',
          rulesMarkdown: '',
          interfaceMarkdown: '',
        },
      ],
    }),
    makeSlice({
      slice: 'work_queue',
      summary: 'Displays queued, active, and completed work orders.',
      capabilities: [
        {
          capability: 'browse_work_orders',
          title: 'Browse Work Orders',
          slice: 'work_queue',
          summary: 'Lists CTO-to-CTEO queue items grouped by status.',
          intentions: ['track-agent-queue'],
          exports: ['WorkQueueBoard'],
          calls: [],
          isPlanOnly: false,
          filePath: 'aquila-slices/work_queue/capabilities/browse_work_orders.md',
          flowMarkdown: '',
          rulesMarkdown: '',
          interfaceMarkdown: '',
        },
      ],
    }),
  ];

  return {
    meta: {
      aquilaVersion: '0.2.20261125',
      repoName: 'aquila-first',
      scannedRoot: '/repo',
      slicesDir: 'aquila-slices',
      hasIntentionsCatalog: overrides.hasIntentionsCatalog ?? true,
      hasQueueDir: true,
      intentionsVisionMarkdown: overrides.intentionsVisionMarkdown ?? '',
      generatedAt: '2026-11-25T12:00:00Z',
      stats: {
        intentions: intentions.length,
        slices: slices.length,
        rootSlices: slices.length,
        capabilities: 3,
        libraries: 1,
        dbTables: 0,
        queue: {
          total: 0,
          queue: 0,
          inProgress: 0,
          hitl: 0,
          completed: 0,
          active: 0,
        },
        errors: 0,
        warnings: 0,
      },
    },
    intentions,
    slices,
    libraries: [],
    queue: {
      hasQueueDir: true,
      items: [],
    },
    diagnostics: [],
  };
}

describe('CpoIntentionsScreen', () => {
  it('renders a light minimalist layout without dark containers or outdated terminology', () => {
    const model = makeModel({
      intentionsVisionMarkdown: 'Deliver **clear** outcomes with `minimal` UI.',
    });

    const { container } = render(<CpoIntentionsScreen model={model} />);

    expect(screen.getByRole('heading', { name: 'Product Intentions' })).toBeInTheDocument();
    expect(
      screen.getByText('High-level product outcomes and the features that deliver them.'),
    ).toBeInTheDocument();
    expect(screen.getByText('2 intentions')).toBeInTheDocument();

    const html = container.innerHTML;
    expect(html).not.toContain('bg-slate-900');
    expect(html).not.toContain('bg-slate-950');
    expect(html).not.toContain('bg-indigo-950');
    expect(html).not.toContain('border-slate-800');
    expect(html).not.toContain('text-slate-100');

    const disallowedCopy = new RegExp(['black', 'box'].join('[- ]?'), 'i');
    expect(container.textContent ?? '').not.toMatch(disallowedCopy);
  });

  it('renders the quiet vision callout when intentionsVisionMarkdown is present and omits it when empty', () => {
    const withVision = makeModel({
      intentionsVisionMarkdown:
        '# Vision\nEmpower **product owners** with `zero-lock-in` visibility.\n- Trace outcomes to features',
    });

    const { rerender } = render(<CpoIntentionsScreen model={withVision} />);

    const banner = screen.getByRole('region', { name: 'Product Vision' });
    expect(banner).toBeInTheDocument();
    expect(within(banner).getByText('Vision')).toBeInTheDocument();
    expect(within(banner).getByText('product owners')).toBeInTheDocument();
    expect(within(banner).getByText('zero-lock-in')).toBeInTheDocument();
    expect(within(banner).getByText(/Trace outcomes to features/)).toBeInTheDocument();

    const withoutVision = makeModel({ intentionsVisionMarkdown: '   ' });
    rerender(<CpoIntentionsScreen model={withoutVision} />);
    expect(screen.queryByRole('region', { name: 'Product Vision' })).not.toBeInTheDocument();
  });

  it('renders intention cards with Derived-only badge behavior and no noisy id or catalog pills', () => {
    const model = makeModel();
    render(<CpoIntentionsScreen model={model} />);

    const catalogCard = screen.getByTestId('intention-card-explore-architecture');
    expect(within(catalogCard).getByText('Explore System Architecture')).toBeInTheDocument();
    expect(
      within(catalogCard).getByText('Understand how slices collaborate and trace boundaries.'),
    ).toBeInTheDocument();
    expect(within(catalogCard).queryByText('explore-architecture')).not.toBeInTheDocument();
    expect(within(catalogCard).queryByText(/^catalog$/i)).not.toBeInTheDocument();
    expect(within(catalogCard).queryByText(/^derived$/i)).not.toBeInTheDocument();

    const derivedCard = screen.getByTestId('intention-card-track-agent-queue');
    expect(within(derivedCard).getByText('Monitor Agentic Queue')).toBeInTheDocument();
    expect(within(derivedCard).queryByText('track-agent-queue')).not.toBeInTheDocument();
    expect(within(derivedCard).getByText('Derived')).toBeInTheDocument();
  });

  it('renders enabling features immediately on initial load without expand toggles and navigates on slice click', () => {
    const onOpenSliceInMap = vi.fn();
    const model = makeModel();

    render(<CpoIntentionsScreen model={model} onOpenSliceInMap={onOpenSliceInMap} />);

    const card = screen.getByTestId('intention-card-explore-architecture');

    expect(within(card).queryByRole('button', { expanded: false })).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { expanded: true })).not.toBeInTheDocument();

    expect(within(card).getByText('Render Slice Graph')).toBeInTheDocument();
    expect(
      within(card).getByText('Visualizes parent-child and call edges across slices.'),
    ).toBeInTheDocument();
    expect(within(card).getByText('Inspect Slice Internals')).toBeInTheDocument();
    expect(
      within(card).getByText('Shows capabilities, calls, libraries, and policy rules.'),
    ).toBeInTheDocument();
    expect(within(card).queryByText('render_slice_graph')).not.toBeInTheDocument();

    const sliceBtn = within(card).getByRole('button', { name: 'slice_inspector ↗' });
    fireEvent.click(sliceBtn);
    expect(onOpenSliceInMap).toHaveBeenCalledTimes(1);
    expect(onOpenSliceInMap).toHaveBeenCalledWith('slice_inspector');
  });

  it('filters intentions by intention fields, slice name, and capability title/summary/slug, with Reset search', () => {
    const model = makeModel();
    render(<CpoIntentionsScreen model={model} />);

    const searchInput = screen.getByLabelText('Search intentions');

    // Filter by intention title (case-insensitive)
    fireEvent.change(searchInput, { target: { value: 'AGENTIC' } });
    expect(screen.queryByTestId('intention-card-explore-architecture')).not.toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();
    expect(screen.getByText('1 of 2')).toBeInTheDocument();

    // Filter by intention id
    fireEvent.change(searchInput, { target: { value: 'explore-architecture' } });
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.queryByTestId('intention-card-track-agent-queue')).not.toBeInTheDocument();

    // Filter by intention summary
    fireEvent.change(searchInput, { target: { value: 'work orders' } });
    expect(screen.queryByTestId('intention-card-explore-architecture')).not.toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();

    // Filter by enabling slice name
    fireEvent.change(searchInput, { target: { value: 'slice_inspector' } });
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.queryByTestId('intention-card-track-agent-queue')).not.toBeInTheDocument();

    // Filter by capability title
    fireEvent.change(searchInput, { target: { value: 'Browse Work Orders' } });
    expect(screen.queryByTestId('intention-card-explore-architecture')).not.toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();

    // Filter by capability summary
    fireEvent.change(searchInput, { target: { value: 'parent-child and call edges' } });
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.queryByTestId('intention-card-track-agent-queue')).not.toBeInTheDocument();

    // Filter by capability slug
    fireEvent.change(searchInput, { target: { value: 'browse_work_orders' } });
    expect(screen.queryByTestId('intention-card-explore-architecture')).not.toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();

    // No match state + Reset search
    fireEvent.change(searchInput, { target: { value: 'nonexistent-query' } });
    expect(screen.getByText('0 of 2')).toBeInTheDocument();
    const noMatchRegion = screen.getByRole('region', { name: 'No matching intentions' });
    expect(within(noMatchRegion).getByText(/nonexistent-query/)).toBeInTheDocument();

    fireEvent.click(within(noMatchRegion).getByRole('button', { name: 'Reset search' }));
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();
    expect(screen.getByText('2 intentions')).toBeInTheDocument();
  });

  it('handles unresolved slices/capabilities and intentions with no mapped features gracefully', () => {
    const model = makeModel({
      intentions: [
        {
          id: 'unmapped-goal',
          title: 'Unmapped Goal',
          summary: 'Catalog entry with no capabilities yet.',
          source: 'catalog',
          capabilityCount: 0,
          enablingSlices: [],
        },
        {
          id: 'empty-cap-slice-goal',
          title: 'Slice Without Capabilities',
          summary: 'Has an enablingSlices entry with zero capabilities.',
          source: 'catalog',
          capabilityCount: 0,
          enablingSlices: [{ slice: 'empty_slice', capabilities: [] }],
        },
        {
          id: 'missing-slice-goal',
          title: 'Missing Slice Goal',
          summary: 'Points to a slice not present in model.slices.',
          source: 'derived',
          capabilityCount: 1,
          enablingSlices: [{ slice: 'ghost_slice', capabilities: ['ghost_cap'] }],
        },
      ],
      slices: [],
    });

    render(<CpoIntentionsScreen model={model} />);

    const unmappedCard = screen.getByTestId('intention-card-unmapped-goal');
    expect(
      within(unmappedCard).getByText('No enabling features mapped to this intention yet.'),
    ).toBeInTheDocument();

    const emptyCapCard = screen.getByTestId('intention-card-empty-cap-slice-goal');
    expect(
      within(emptyCapCard).getByText('No enabling features mapped to this intention yet.'),
    ).toBeInTheDocument();

    const missingCard = screen.getByTestId('intention-card-missing-slice-goal');
    expect(within(missingCard).getByRole('button', { name: 'ghost_slice ↗' })).toBeInTheDocument();
    expect(within(missingCard).getByText('ghost_cap')).toBeInTheDocument();
  });

  it('displays a clean empty state and hides search when model.intentions is empty', () => {
    const emptyModel = makeModel({
      intentions: [],
      slices: [],
      hasIntentionsCatalog: false,
      intentionsVisionMarkdown: '',
    });

    render(<CpoIntentionsScreen model={emptyModel} />);

    const emptyRegion = screen.getByRole('region', { name: 'No intentions available' });
    expect(within(emptyRegion).getByText('No product intentions defined yet')).toBeInTheDocument();
    expect(within(emptyRegion).getByText('aquila-intentions.md')).toBeInTheDocument();
    expect(within(emptyRegion).getByText('intentions')).toBeInTheDocument();
    expect(screen.queryByLabelText('Search intentions')).not.toBeInTheDocument();
  });
});
