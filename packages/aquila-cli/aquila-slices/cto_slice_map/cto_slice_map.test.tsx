// @vitest-environment jsdom
// @aquila-slice cto_slice_map

import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type {
  AquilaModel,
  LayoutPositions,
  SliceNode,
} from '../../aquila-libraries/aquila_schema/index.js';
import { CtoSliceMap, computeRelativeEdgeTiers } from './index.js';
import { buildAggregatedSliceEdges } from './edgeWeights.js';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      private callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        this.callback(
          [
            {
              target,
              contentRect: {
                x: 0,
                y: 0,
                width: 1000,
                height: 700,
                top: 0,
                left: 0,
                bottom: 700,
                right: 1000,
                toJSON: () => ({}),
              },
              borderBoxSize: [],
              contentBoxSize: [],
              devicePixelContentBoxSize: [],
            },
          ],
          this,
        );
      }
      unobserve() {}
      disconnect() {}
    };
  }

  if (typeof globalThis.DOMMatrixReadOnly === 'undefined') {
    globalThis.DOMMatrixReadOnly = class DOMMatrixReadOnly {
      m11 = 1;
      m12 = 0;
      m21 = 0;
      m22 = 1;
      m41 = 0;
      m42 = 0;
      constructor(_init?: string | number[]) {}
    } as unknown as typeof DOMMatrixReadOnly;
  }

  // Provide non-zero layout dimensions for React Flow viewport in jsdom
  Object.defineProperties(HTMLElement.prototype, {
    offsetWidth: {
      configurable: true,
      get() {
        return 800;
      },
    },
    offsetHeight: {
      configurable: true,
      get() {
        return 600;
      },
    },
  });
});

afterEach(() => {
  cleanup();
});

function makeSlice(overrides: Partial<SliceNode> & { slice: string }): SliceNode {
  return {
    folder: `aquila-slices/${overrides.slice}`,
    filePath: `aquila-slices/${overrides.slice}/aquila-slice-${overrides.slice}.md`,
    summary: `Summary for ${overrides.slice}`,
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
    exports: [],
    inboundCalls: [],
    capabilities: [
      {
        capability: `${overrides.slice}_cap`,
        title: `${overrides.slice} Capability`,
        slice: overrides.slice,
        summary: 'Detailed capability summary',
        intentions: ['navigate-architecture-and-governance'],
        exports: ['Thing'],
        calls: [],
        isPlanOnly: false,
        filePath: `aquila-slices/${overrides.slice}/capabilities/cap.md`,
        flowMarkdown: 'Flow steps',
        rulesMarkdown: 'Rules',
        interfaceMarkdown: '',
      },
    ],
    domainMarkdown: `Domain description for ${overrides.slice}`,
    capabilitiesMarkdown: '',
    databaseMarkdown: 'None',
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

function makeModel(slices: SliceNode[]): AquilaModel {
  return {
    meta: {
      aquilaVersion: '0.2.20261125',
      repoName: 'test-repo',
      scannedRoot: '/tmp/test-repo',
      slicesDir: 'aquila-slices',
      hasIntentionsCatalog: true,
      hasQueueDir: true,
      intentionsVisionMarkdown: '',
      generatedAt: '2026-11-25T12:00:00Z',
      stats: {
        intentions: 1,
        slices: slices.length,
        rootSlices: slices.filter((s) => s.parent === null).length,
        capabilities: slices.reduce((acc, s) => acc + s.capabilities.length, 0),
        libraries: 0,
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
    intentions: [],
    slices,
    libraries: [],
    queue: { hasQueueDir: true, items: [] },
    diagnostics: [],
  };
}

describe('computeRelativeEdgeTiers', () => {
  it('assigns relativistic tiers for {2, 3, 6, 10}', () => {
    const result = computeRelativeEdgeTiers([
      { id: 'e2', weight: 2 },
      { id: 'e3', weight: 3 },
      { id: 'e6', weight: 6 },
      { id: 'e10', weight: 10 },
    ]);

    expect(result).toEqual({
      e2: 1,
      e3: 1,
      e6: 2,
      e10: 3,
    });
  });

  it('assigns Tier 1 to all edges when all weights are equal', () => {
    const result = computeRelativeEdgeTiers([
      { id: 'a', weight: 4 },
      { id: 'b', weight: 4 },
      { id: 'c', weight: 4 },
    ]);

    expect(result).toEqual({
      a: 1,
      b: 1,
      c: 1,
    });
  });

  it('returns empty object for empty edge list', () => {
    expect(computeRelativeEdgeTiers([])).toEqual({});
  });
});

describe('buildAggregatedSliceEdges', () => {
  it('aggregates bidirectional calls into one pair edge and treats empty symbols as weight 1 per direction', () => {
    const alpha = makeSlice({
      slice: 'alpha',
      calls: [{ slice: 'beta', symbols: ['Foo', 'Bar'] }],
    });
    const beta = makeSlice({
      slice: 'beta',
      calls: [{ slice: 'alpha', symbols: [] }],
    });
    const gamma = makeSlice({
      slice: 'gamma',
      calls: [{ slice: 'beta', symbols: ['Baz', 'Qux', 'Quux', 'Corge'] }],
    });

    const edges = buildAggregatedSliceEdges([alpha, beta, gamma]);
    expect(edges).toHaveLength(2);

    const alphaBeta = edges.find((e) => e.id === 'alpha__beta');
    expect(alphaBeta).toBeDefined();
    expect(alphaBeta?.direction).toBe('↔');
    expect(alphaBeta?.aToBSymbols).toEqual(['Foo', 'Bar']);
    expect(alphaBeta?.bToASymbols).toEqual([]);
    // 2 symbols from alpha->beta + 1 fallback from beta->alpha = 3
    expect(alphaBeta?.weight).toBe(3);

    const betaGamma = edges.find((e) => e.id === 'beta__gamma');
    expect(betaGamma?.weight).toBe(4);
    expect(betaGamma?.source).toBe('gamma');
    expect(betaGamma?.target).toBe('beta');
  });
});

describe('CtoSliceMap', () => {
  const layoutPositions: LayoutPositions = {};

  function buildHierarchyModel(): AquilaModel {
    const ctoSliceMap = makeSlice({
      slice: 'cto_slice_map',
      summary: 'NEVER_ON_CARD_SUMMARY_MAP',
      parent: null,
      children: ['slice_inspector', 'edge_legend'],
      calls: [{ slice: 'slice_inspector', symbols: ['SliceInspectorPanel'] }],
      policy: { preset: 'fully-automated', instructions: [] },
      workStatus: {
        hasUpcoming: true,
        topStatus: 'in-progress',
        directCount: 1,
        descendantCount: 0,
        totalActiveCount: 1,
        directOrderIds: ['2026-11-25-02'],
        descendantOrderIds: [],
        hasDirectPlan: false,
        descendantPlanSlices: [],
      },
    });

    const repoScanner = makeSlice({
      slice: 'repo_scanner',
      summary: 'NEVER_ON_CARD_SUMMARY_SCANNER',
      parent: null,
      children: [],
      calls: [],
      policy: { preset: 'plan-gated', instructions: [] },
    });

    const sliceInspector = makeSlice({
      slice: 'slice_inspector',
      summary: 'NEVER_ON_CARD_SUMMARY_INSPECTOR',
      parent: 'cto_slice_map',
      children: [],
      calls: [],
      policy: { preset: 'migration-gated', instructions: [] },
    });

    const edgeLegend = makeSlice({
      slice: 'edge_legend',
      summary: 'NEVER_ON_CARD_SUMMARY_LEGEND',
      parent: 'cto_slice_map',
      children: [],
      calls: [],
      policy: { preset: 'locked', instructions: [] },
    });

    return makeModel([ctoSliceMap, repoScanner, sliceInspector, edgeLegend]);
  }

  it('renders empty-state prompt when repository has 0 slices', () => {
    render(
      <CtoSliceMap
        model={makeModel([])}
        layoutPositions={layoutPositions}
      />,
    );

    expect(screen.getByTestId('cto-slice-map-empty')).toBeInTheDocument();
    expect(screen.getByText(/No Aquila slices found/i)).toBeInTheDocument();
  });

  it('renders only root slices at root level, enforces minimalist cards, and navigates zoom-in and back via breadcrumbs', () => {
    const onOpenSliceWork = vi.fn();
    const model = buildHierarchyModel();

    render(
      <CtoSliceMap
        model={model}
        layoutPositions={layoutPositions}
        onOpenSliceWork={onOpenSliceWork}
      />,
    );

    // Root slices visible
    const mapNode = screen.getByTestId('slice-node-cto_slice_map');
    expect(mapNode).toBeInTheDocument();
    expect(screen.getByTestId('slice-node-repo_scanner')).toBeInTheDocument();

    // Child slices hidden at root level
    expect(screen.queryByTestId('slice-node-slice_inspector')).not.toBeInTheDocument();
    expect(screen.queryByTestId('slice-node-edge_legend')).not.toBeInTheDocument();

    // Minimalist card content checks: slice name, +N pill on parent, sprout badge
    expect(within(mapNode).getByText('cto_slice_map')).toBeInTheDocument();
    expect(within(mapNode).getByTestId('child-pill-cto_slice_map')).toHaveTextContent('+2');
    expect(screen.queryByTestId('child-pill-repo_scanner')).not.toBeInTheDocument();

    // NEVER show summary, capability count, or intention count on canvas card
    expect(within(mapNode).queryByText(/NEVER_ON_CARD_SUMMARY/i)).not.toBeInTheDocument();
    expect(within(mapNode).queryByText(/capability|capabilities/i)).not.toBeInTheDocument();
    expect(within(mapNode).queryByText(/intention|intentions/i)).not.toBeInTheDocument();

    // Clicking sprout badge triggers onOpenSliceWork without opening action popover
    const sprout = within(mapNode).getByTestId('sprout-badge-cto_slice_map');
    fireEvent.click(sprout);
    expect(onOpenSliceWork).toHaveBeenCalledWith('cto_slice_map');
    expect(screen.queryByTestId('slice-action-menu')).not.toBeInTheDocument();

    // Click parent slice -> action menu shows Zoom In + See Internals
    fireEvent.click(mapNode);
    const menu = screen.getByTestId('slice-action-menu');
    expect(within(menu).getByRole('menuitem', { name: /Zoom In/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /See Internals/i })).toBeInTheDocument();

    // Zoom In -> renders [parent, ...directChildren], hides unrelated root slice
    fireEvent.click(within(menu).getByRole('menuitem', { name: /Zoom In/i }));
    expect(screen.queryByTestId('slice-action-menu')).not.toBeInTheDocument();
    expect(screen.getByTestId('cto-slice-map')).toHaveAttribute('data-scope-key', 'parent:cto_slice_map');

    const parentAnchor = screen.getByTestId('slice-node-cto_slice_map');
    expect(parentAnchor).toHaveAttribute('data-parent-anchor', 'true');
    expect(screen.getByTestId('slice-node-slice_inspector')).toBeInTheDocument();
    expect(screen.getByTestId('slice-node-edge_legend')).toBeInTheDocument();
    expect(screen.queryByTestId('slice-node-repo_scanner')).not.toBeInTheDocument();

    // Breadcrumb shows Root / cto_slice_map; clicking Root returns to root scope
    const nav = screen.getByRole('navigation', { name: /Slice hierarchy breadcrumb/i });
    expect(within(nav).getByRole('button', { name: 'cto_slice_map' })).toBeInTheDocument();
    fireEvent.click(within(nav).getByRole('button', { name: 'Root' }));

    expect(screen.getByTestId('cto-slice-map')).toHaveAttribute('data-scope-key', 'root');
    expect(screen.getByTestId('slice-node-repo_scanner')).toBeInTheDocument();
    expect(screen.queryByTestId('slice-node-slice_inspector')).not.toBeInTheDocument();
  });

  it('supports right-click context menu, hides Zoom In on leaf/zoomed-parent, opens SliceInspectorPanel, and switches inspected child', () => {
    const model = buildHierarchyModel();

    render(
      <CtoSliceMap
        model={model}
        layoutPositions={layoutPositions}
      />,
    );

    // Right-click leaf slice repo_scanner -> only See Internals
    const leafNode = screen.getByTestId('slice-node-repo_scanner');
    fireEvent.contextMenu(leafNode);
    const leafMenu = screen.getByTestId('slice-action-menu');
    expect(within(leafMenu).queryByRole('menuitem', { name: /Zoom In/i })).not.toBeInTheDocument();
    expect(within(leafMenu).getByRole('menuitem', { name: /See Internals/i })).toBeInTheDocument();

    // Clicking canvas background closes popover
    const pane = document.querySelector('.react-flow__pane');
    expect(pane).not.toBeNull();
    fireEvent.click(pane!);
    expect(screen.queryByTestId('slice-action-menu')).not.toBeInTheDocument();

    // Open menu on cto_slice_map, Zoom In, then open menu on zoomed parent itself -> only See Internals
    fireEvent.click(screen.getByTestId('slice-node-cto_slice_map'));
    fireEvent.click(screen.getByRole('menuitem', { name: /Zoom In/i }));

    fireEvent.click(screen.getByTestId('slice-node-cto_slice_map'));
    const zoomedParentMenu = screen.getByTestId('slice-action-menu');
    expect(within(zoomedParentMenu).queryByRole('menuitem', { name: /Zoom In/i })).not.toBeInTheDocument();
    fireEvent.click(within(zoomedParentMenu).getByRole('menuitem', { name: /See Internals/i }));

    // SliceInspectorPanel opens for cto_slice_map
    expect(screen.getByRole('button', { name: 'Close inspector' })).toBeInTheDocument();
    expect(screen.getByText('NEVER_ON_CARD_SUMMARY_MAP')).toBeInTheDocument();

    // Clicking child inside SliceInspectorPanel switches inspected slice to slice_inspector
    fireEvent.click(
      screen.getByRole('button', { name: /slice_inspector\s+Inspect/i }),
    );
    expect(screen.getByText('NEVER_ON_CARD_SUMMARY_INSPECTOR')).toBeInTheDocument();
  });

  it('shows relativistic edge tooltip on edge hover/click and hydrates persisted layoutPositions', () => {
    const model = buildHierarchyModel();
    const persisted: LayoutPositions = {
      root: {
        cto_slice_map: { x: 120, y: 90 },
        repo_scanner: { x: 420, y: 90 },
      },
      'parent:cto_slice_map': {
        cto_slice_map: { x: 300, y: 50 },
        slice_inspector: { x: 150, y: 240 },
        edge_legend: { x: 450, y: 240 },
      },
    };

    render(
      <CtoSliceMap
        model={model}
        layoutPositions={persisted}
        focusedSlice="slice_inspector"
      />,
    );

    const rfParent = screen.getByTestId('rf__node-cto_slice_map');
    expect(rfParent.style.transform).toContain('300px,50px');

    const edgeGroup = screen.getByTestId('rf__edge-cto_slice_map__slice_inspector');
    expect(edgeGroup).toBeInTheDocument();
    const path = edgeGroup.querySelector('.react-flow__edge-path');
    expect(path).toHaveStyle({ strokeWidth: '1.5', stroke: '#94a3b8' });

    // Tooltip is NOT permanently visible on canvas
    expect(screen.queryByTestId('edge-tooltip')).not.toBeInTheDocument();

    // Clicking the edge displays exact weight and imported symbol names in tooltip
    fireEvent.click(edgeGroup);
    const tooltip = screen.getByTestId('edge-tooltip');
    expect(within(tooltip).getByText(/Tier 1 · 1/)).toBeInTheDocument();
    expect(within(tooltip).getByText(/SliceInspectorPanel/)).toBeInTheDocument();

    // Clicking pane dismisses edge tooltip
    const pane = document.querySelector('.react-flow__pane');
    fireEvent.click(pane!);
    expect(screen.queryByTestId('edge-tooltip')).not.toBeInTheDocument();
  });

  it('navigates automatically to parent scope and highlights node when focusedSlice changes to a nested slice', () => {
    const model = buildHierarchyModel();

    const { rerender } = render(
      <CtoSliceMap
        model={model}
        layoutPositions={layoutPositions}
        focusedSlice={null}
      />,
    );

    expect(screen.queryByTestId('slice-node-slice_inspector')).not.toBeInTheDocument();

    rerender(
      <CtoSliceMap
        model={model}
        layoutPositions={layoutPositions}
        focusedSlice="slice_inspector"
      />,
    );

    expect(screen.getByTestId('cto-slice-map')).toHaveAttribute('data-scope-key', 'parent:cto_slice_map');
    const inspectedNode = screen.getByTestId('slice-node-slice_inspector');
    expect(inspectedNode).toBeInTheDocument();
    expect(inspectedNode).toHaveAttribute('data-focused', 'true');
  });
});
