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
  it('renders the vision banner when intentionsVisionMarkdown is present and omits it when absent', () => {
    const withVision = makeModel({
      intentionsVisionMarkdown:
        '# Vision\nEmpower **product owners** with `zero-lock-in` visibility.\n- Trace outcomes to slices',
    });

    const { rerender } = render(<CpoIntentionsScreen model={withVision} />);

    const banner = screen.getByRole('region', { name: 'Product Vision' });
    expect(banner).toBeInTheDocument();
    expect(within(banner).getByText('product owners')).toBeInTheDocument();
    expect(within(banner).getByText('zero-lock-in')).toBeInTheDocument();
    expect(within(banner).getByText(/Trace outcomes to slices/)).toBeInTheDocument();

    const withoutVision = makeModel({ intentionsVisionMarkdown: '   ' });
    rerender(<CpoIntentionsScreen model={withoutVision} />);
    expect(screen.queryByRole('region', { name: 'Product Vision' })).not.toBeInTheDocument();
  });

  it('renders intention cards with title, id slug, summary, and catalog/derived badges', () => {
    const model = makeModel();
    render(<CpoIntentionsScreen model={model} />);

    const catalogCard = screen.getByTestId('intention-card-explore-architecture');
    expect(within(catalogCard).getByText('Explore System Architecture')).toBeInTheDocument();
    expect(within(catalogCard).getByText('explore-architecture')).toBeInTheDocument();
    expect(
      within(catalogCard).getByText('Understand how slices collaborate and trace boundaries.'),
    ).toBeInTheDocument();
    expect(within(catalogCard).getByText('catalog')).toBeInTheDocument();
    expect(within(catalogCard).getByText(/2 slices · 2 capabilities/)).toBeInTheDocument();

    const derivedCard = screen.getByTestId('intention-card-track-agent-queue');
    expect(within(derivedCard).getByText('Monitor Agentic Queue')).toBeInTheDocument();
    expect(within(derivedCard).getByText('track-agent-queue')).toBeInTheDocument();
    expect(within(derivedCard).getByText('derived')).toBeInTheDocument();
    expect(within(derivedCard).getByText(/1 slice · 1 capability/)).toBeInTheDocument();
  });

  it('handles derived intentions gracefully when aquila-intentions.md is absent', () => {
    const model = makeModel({
      hasIntentionsCatalog: false,
      intentionsVisionMarkdown: '',
      intentions: [
        {
          id: 'derived-only-goal',
          title: 'Derived Only Goal',
          summary: 'Inferred directly from capability frontmatter.',
          source: 'derived',
          capabilityCount: 1,
          enablingSlices: [{ slice: 'cto_slice_map', capabilities: ['render_slice_graph'] }],
        },
      ],
    });

    render(<CpoIntentionsScreen model={model} />);

    expect(screen.queryByRole('region', { name: 'Product Vision' })).not.toBeInTheDocument();
    expect(screen.getByText('Derived Only Goal')).toBeInTheDocument();
    expect(screen.getByText('derived')).toBeInTheDocument();
    expect(screen.getByText('1 derived')).toBeInTheDocument();
  });

  it('filters intentions by title, id, summary, and enabling slice name, and shows a clear no-match state', () => {
    const model = makeModel();
    render(<CpoIntentionsScreen model={model} />);

    const searchInput = screen.getByLabelText('Search intentions');

    // Filter by title (case-insensitive)
    fireEvent.change(searchInput, { target: { value: 'AGENTIC' } });
    expect(screen.queryByTestId('intention-card-explore-architecture')).not.toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();

    // Filter by id
    fireEvent.change(searchInput, { target: { value: 'explore-architecture' } });
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.queryByTestId('intention-card-track-agent-queue')).not.toBeInTheDocument();

    // Filter by summary
    fireEvent.change(searchInput, { target: { value: 'work orders' } });
    expect(screen.queryByTestId('intention-card-explore-architecture')).not.toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();

    // Filter by enabling slice name
    fireEvent.change(searchInput, { target: { value: 'slice_inspector' } });
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.queryByTestId('intention-card-track-agent-queue')).not.toBeInTheDocument();

    // No match state + reset
    fireEvent.change(searchInput, { target: { value: 'nonexistent-query' } });
    const noMatchRegion = screen.getByRole('region', { name: 'No matching intentions' });
    expect(within(noMatchRegion).getByText(/nonexistent-query/)).toBeInTheDocument();

    fireEvent.click(within(noMatchRegion).getByRole('button', { name: 'Reset search' }));
    expect(screen.getByTestId('intention-card-explore-architecture')).toBeInTheDocument();
    expect(screen.getByTestId('intention-card-track-agent-queue')).toBeInTheDocument();
  });

  it('expands an intention card to show enabling slices and resolved capability titles/summaries, and invokes onOpenSliceInMap', () => {
    const onOpenSliceInMap = vi.fn();
    const model = makeModel();

    render(<CpoIntentionsScreen model={model} onOpenSliceInMap={onOpenSliceInMap} />);

    const card = screen.getByTestId('intention-card-explore-architecture');
    const toggleBtn = within(card).getByRole('button', { expanded: false });

    expect(within(card).queryByText('Render Slice Graph')).not.toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(within(card).getByRole('button', { expanded: true })).toBeInTheDocument();

    expect(within(card).getByText('Render Slice Graph')).toBeInTheDocument();
    expect(
      within(card).getByText('Visualizes parent-child and call edges across slices.'),
    ).toBeInTheDocument();
    expect(within(card).getByText('Inspect Slice Internals')).toBeInTheDocument();
    expect(
      within(card).getByText('Shows capabilities, calls, libraries, and policy rules.'),
    ).toBeInTheDocument();

    const sliceBtn = within(card).getByRole('button', { name: /slice_inspector/ });
    fireEvent.click(sliceBtn);
    expect(onOpenSliceInMap).toHaveBeenCalledTimes(1);
    expect(onOpenSliceInMap).toHaveBeenCalledWith('slice_inspector');
  });

  it('handles unresolved slices/capabilities and empty enablingSlices gracefully on expand', () => {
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
    fireEvent.click(within(unmappedCard).getByRole('button', { expanded: false }));
    expect(
      within(unmappedCard).getByText('No enabling slices or capabilities declare this intention yet.'),
    ).toBeInTheDocument();

    const missingCard = screen.getByTestId('intention-card-missing-slice-goal');
    fireEvent.click(within(missingCard).getByRole('button', { expanded: false }));
    expect(within(missingCard).getByRole('button', { name: /ghost_slice/ })).toBeInTheDocument();
    expect(within(missingCard).getAllByText('ghost_cap').length).toBeGreaterThanOrEqual(1);
  });

  it('displays a clear empty state when model.intentions is empty', () => {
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
    expect(screen.queryByLabelText('Search intentions')).not.toBeInTheDocument();
  });
});
