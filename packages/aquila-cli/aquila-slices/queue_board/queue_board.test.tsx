// @vitest-environment jsdom
// @aquila-slice queue_board

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  AquilaModel,
  SliceNode,
  WorkOrderItem,
} from '../../aquila-libraries/aquila_schema/index.js';
import { QueueBoardScreen } from './index.js';

afterEach(() => {
  cleanup();
});

function makeSlice(overrides: Partial<SliceNode> = {}): SliceNode {
  return {
    slice: 'root_slice',
    folder: 'aquila-slices/root_slice',
    filePath: 'aquila-slices/root_slice/aquila-slice-root_slice.md',
    summary: 'Root slice summary.',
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
    capabilities: [],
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

function makeOrder(overrides: Partial<WorkOrderItem> = {}): WorkOrderItem {
  return {
    id: '2026-11-25-01-sample-order',
    fileName: '2026-11-25-01-sample-order.md',
    filePath: 'agentic-development/development-queue/queue/2026-11-25-01-sample-order.md',
    status: 'queue',
    gateTag: null,
    title: 'Sample Work Order',
    summary: 'Sample work order summary.',
    createdBy: 'aquila-cto',
    targetSlices: ['root_slice'],
    targetLibraries: [],
    dependsOn: null,
    resumeBranch: null,
    objectiveMarkdown: 'Deliver sample objective.',
    specsMarkdown: 'Implement sample specs.',
    glueMarkdown: 'Wire sample glue.',
    decisionsMarkdown: 'Chose sample architecture.',
    receiptMarkdown: '',
    ...overrides,
  };
}

function makeModel(overrides: {
  hasQueueDir?: boolean;
  items?: WorkOrderItem[];
  slices?: SliceNode[];
} = {}): AquilaModel {
  const hasQueueDir = overrides.hasQueueDir ?? true;
  const items = overrides.items ?? [];
  const slices = overrides.slices ?? [];

  return {
    meta: {
      aquilaVersion: '0.2.20261125',
      repoName: 'aquila-first',
      scannedRoot: '/repo',
      slicesDir: 'aquila-slices',
      hasIntentionsCatalog: true,
      hasQueueDir,
      intentionsVisionMarkdown: '',
      generatedAt: '2026-11-25T12:00:00Z',
      stats: {
        intentions: 0,
        slices: slices.length,
        rootSlices: slices.filter((s) => s.parent === null).length,
        capabilities: 0,
        libraries: 1,
        dbTables: 0,
        queue: {
          total: items.length,
          queue: items.filter((i) => i.status === 'queue').length,
          inProgress: items.filter((i) => i.status === 'in-progress').length,
          hitl: items.filter((i) => i.status === 'human-in-the-loop').length,
          completed: items.filter((i) => i.status === 'completed').length,
          active: items.filter((i) => i.status !== 'completed').length,
        },
        errors: 0,
        warnings: 0,
      },
    },
    intentions: [],
    slices,
    libraries: [],
    queue: {
      hasQueueDir,
      items,
    },
    diagnostics: [],
  };
}

describe('QueueBoardScreen', () => {
  it('renders an informational empty state when model.queue.hasQueueDir is false', () => {
    const model = makeModel({ hasQueueDir: false, items: [] });

    render(<QueueBoardScreen model={model} />);

    const emptySection = screen.getByRole('region', {
      name: 'Development queue not configured',
    });
    expect(within(emptySection).getByText('No development-queue directory found')).toBeInTheDocument();
    expect(
      within(emptySection).getByText('agentic-development/development-queue/'),
    ).toBeInTheDocument();
    expect(within(emptySection).getByText('aquila-cto')).toBeInTheDocument();
    expect(within(emptySection).getByText('aquila-cteo')).toBeInTheDocument();
    expect(screen.queryByTestId('queue-column-queue')).not.toBeInTheDocument();
  });

  it('renders 4 workflow columns in order with cards, Depends On indicator, and HITL gate tags', () => {
    const items: WorkOrderItem[] = [
      makeOrder({
        id: '2026-11-25-01-queued-task',
        status: 'queue',
        title: 'Build Queue Parser',
        dependsOn: '2026-11-25-00-schema',
        targetSlices: ['repo_scanner'],
      }),
      makeOrder({
        id: '2026-11-25-02-active-task',
        status: 'in-progress',
        title: 'Implement Slice Map',
        targetSlices: ['cto_slice_map'],
      }),
      makeOrder({
        id: '2026-11-25-03-approval-task',
        status: 'human-in-the-loop',
        gateTag: 'APPROVAL_NEEDED',
        title: 'Approve Migration',
        targetSlices: ['auth_core'],
      }),
      makeOrder({
        id: '2026-11-25-04-error-task',
        status: 'human-in-the-loop',
        gateTag: 'ERROR',
        title: 'Fix Failing Build',
        targetSlices: ['queue_board'],
      }),
      makeOrder({
        id: '2026-11-25-05-done-task',
        status: 'completed',
        title: 'Ship Intentions Screen',
        targetSlices: ['cpo_intentions'],
      }),
    ];

    const model = makeModel({ hasQueueDir: true, items });
    render(<QueueBoardScreen model={model} />);

    const regions = screen.getAllByRole('region');
    expect(regions.map((r) => r.getAttribute('data-testid'))).toEqual([
      'queue-column-queue',
      'queue-column-in-progress',
      'queue-column-human-in-the-loop',
      'queue-column-completed',
    ]);

    const queueCol = screen.getByTestId('queue-column-queue');
    expect(within(queueCol).getByText('Queue')).toBeInTheDocument();
    expect(within(queueCol).getByText('Build Queue Parser')).toBeInTheDocument();
    expect(within(queueCol).getByText('2026-11-25-01-queued-task')).toBeInTheDocument();
    expect(within(queueCol).getByText('Depends On:')).toBeInTheDocument();
    expect(within(queueCol).getByText('2026-11-25-00-schema')).toBeInTheDocument();

    const inProgressCol = screen.getByTestId('queue-column-in-progress');
    expect(within(inProgressCol).getByText('In Progress')).toBeInTheDocument();
    expect(within(inProgressCol).getByText('Implement Slice Map')).toBeInTheDocument();

    const hitlCol = screen.getByTestId('queue-column-human-in-the-loop');
    expect(within(hitlCol).getByText('Human-in-the-Loop')).toBeInTheDocument();
    expect(within(hitlCol).getByText('[APPROVAL_NEEDED]')).toBeInTheDocument();
    expect(within(hitlCol).getByText('[ERROR]')).toBeInTheDocument();

    const approvalCard = screen.getByTestId('work-order-card-2026-11-25-03-approval-task');
    expect(approvalCard.className).toContain('border-amber-500/60');
    const errorCard = screen.getByTestId('work-order-card-2026-11-25-04-error-task');
    expect(errorCard.className).toContain('border-rose-500/60');

    const completedCol = screen.getByTestId('queue-column-completed');
    expect(within(completedCol).getByText('Completed')).toBeInTheDocument();
    expect(within(completedCol).getByText('Ship Intentions Screen')).toBeInTheDocument();
  });

  it('filters work orders by sliceFilter including direct child and grandchild slices, guards cycles, and clears filter', () => {
    const slices: SliceNode[] = [
      makeSlice({ slice: 'billing', parent: null, children: ['billing_invoices'] }),
      makeSlice({
        slice: 'billing_invoices',
        parent: 'billing',
        children: ['billing_pdf', 'billing'], // intentional cycle guard test
      }),
      makeSlice({ slice: 'billing_pdf', parent: 'billing_invoices', children: [] }),
      makeSlice({ slice: 'unrelated_slice', parent: null, children: [] }),
    ];

    const items: WorkOrderItem[] = [
      makeOrder({
        id: 'order-root',
        status: 'queue',
        title: 'Root Billing Work',
        targetSlices: ['billing'],
      }),
      makeOrder({
        id: 'order-child',
        status: 'in-progress',
        title: 'Child Invoice Work',
        targetSlices: ['billing_invoices'],
      }),
      makeOrder({
        id: 'order-grandchild',
        status: 'human-in-the-loop',
        gateTag: 'APPROVAL_NEEDED',
        title: 'Grandchild PDF Work',
        targetSlices: ['billing_pdf'],
      }),
      makeOrder({
        id: 'order-unrelated',
        status: 'completed',
        title: 'Unrelated Work',
        targetSlices: ['unrelated_slice'],
      }),
    ];

    const onClearSliceFilter = vi.fn();
    const model = makeModel({ hasQueueDir: true, items, slices });

    render(
      <QueueBoardScreen
        model={model}
        sliceFilter="billing"
        onClearSliceFilter={onClearSliceFilter}
      />,
    );

    const filterPill = screen.getByTestId('slice-filter-pill');
    expect(within(filterPill).getByText(/Filtered by slice:/)).toBeInTheDocument();
    expect(within(filterPill).getByText('billing')).toBeInTheDocument();

    expect(screen.getByTestId('work-order-card-order-root')).toBeInTheDocument();
    expect(screen.getByTestId('work-order-card-order-child')).toBeInTheDocument();
    expect(screen.getByTestId('work-order-card-order-grandchild')).toBeInTheDocument();
    expect(screen.queryByTestId('work-order-card-order-unrelated')).not.toBeInTheDocument();

    fireEvent.click(within(filterPill).getByRole('button', { name: 'Clear filter' }));
    expect(onClearSliceFilter).toHaveBeenCalledTimes(1);
  });

  it('invokes onOpenSliceInMap when clicking a targetSlices chip without opening the detail drawer', () => {
    const onOpenSliceInMap = vi.fn();
    const model = makeModel({
      hasQueueDir: true,
      items: [
        makeOrder({
          id: '2026-11-25-10-chip-test',
          title: 'Chip Test Order',
          targetSlices: ['queue_board', 'cpo_intentions'],
        }),
      ],
    });

    render(<QueueBoardScreen model={model} onOpenSliceInMap={onOpenSliceInMap} />);

    const card = screen.getByTestId('work-order-card-2026-11-25-10-chip-test');
    const sliceChip = within(card).getByRole('button', { name: 'cpo_intentions' });

    fireEvent.click(sliceChip);

    expect(onOpenSliceInMap).toHaveBeenCalledTimes(1);
    expect(onOpenSliceInMap).toHaveBeenCalledWith('cpo_intentions');
    expect(screen.queryByTestId('work-order-drawer')).not.toBeInTheDocument();
  });

  it('opens slide-over detail drawer on card click and renders markdown sections and resumeBranch, closing on Escape and Close button', () => {
    const model = makeModel({
      hasQueueDir: true,
      items: [
        makeOrder({
          id: '2026-11-25-20-drawer-test',
          status: 'human-in-the-loop',
          gateTag: 'ERROR',
          title: 'Inspectable Order',
          summary: 'Detailed summary for inspection.',
          createdBy: 'aquila-cto',
          dependsOn: '2026-11-25-19-prereq',
          resumeBranch: 'feat/aquila-2026-11-25-20-drawer-test',
          targetSlices: ['queue_board'],
          targetLibraries: ['aquila_schema'],
          objectiveMarkdown: 'Implement **drawer** with `Escape` support.',
          specsMarkdown: '- Must render all sections',
          glueMarkdown: 'Wire into `App.tsx`.',
          decisionsMarkdown: 'Used pure React + Tailwind.',
          receiptMarkdown: 'Partial run failed on lint.',
        }),
      ],
    });

    render(<QueueBoardScreen model={model} />);

    expect(screen.queryByTestId('work-order-drawer')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('work-order-card-2026-11-25-20-drawer-test'));

    const drawer = screen.getByTestId('work-order-drawer');
    expect(drawer).toBeInTheDocument();
    expect(within(drawer).getByText('Inspectable Order')).toBeInTheDocument();
    expect(
      within(drawer).getByText('feat/aquila-2026-11-25-20-drawer-test'),
    ).toBeInTheDocument();
    expect(within(drawer).getByText('drawer')).toBeInTheDocument();
    expect(within(drawer).getByText('Must render all sections')).toBeInTheDocument();
    expect(within(drawer).getByText('App.tsx')).toBeInTheDocument();
    expect(within(drawer).getByText('Used pure React + Tailwind.')).toBeInTheDocument();
    expect(within(drawer).getByText('Partial run failed on lint.')).toBeInTheDocument();

    // Close via Escape key
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('work-order-drawer')).not.toBeInTheDocument();

    // Re-open and close via Close button
    fireEvent.click(screen.getByTestId('work-order-card-2026-11-25-20-drawer-test'));
    const reopenedDrawer = screen.getByTestId('work-order-drawer');
    fireEvent.click(within(reopenedDrawer).getByRole('button', { name: 'Close detail drawer' }));
    expect(screen.queryByTestId('work-order-drawer')).not.toBeInTheDocument();
  });
});
