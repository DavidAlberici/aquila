// @vitest-environment jsdom
// @aquila-slice slice_inspector

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Diagnostic, LibrarySpec, SliceNode } from '../../aquila-libraries/aquila_schema/index.js';
import { SliceInspectorPanel, TechSpecificationsView } from './index.js';

afterEach(() => {
  cleanup();
});

function makeSlice(overrides: Partial<SliceNode> = {}): SliceNode {
  return {
    slice: 'ledger_core',
    folder: 'aquila-slices/ledger_core',
    filePath: 'aquila-slices/ledger_core/aquila-slice-ledger_core.md',
    summary: 'Manages double-entry journal postings and balances.',
    parent: 'finance_root',
    children: ['ledger_audit'],
    calls: [
      { slice: 'finance_root', symbols: ['getFiscalPeriod'] },
      { slice: 'ledger_reporting', symbols: ['publishEvent'], relation: 'sibling' },
    ],
    libraries: ['aquila_schema', 'missing_lib'],
    db_prefix: 'ledger_',
    policy: {
      preset: 'migration-gated',
      instructions: ['Always generate reversible SQL migrations.', 'Keep exports pure.'],
    },
    isPlanOnly: false,
    activePlans: [],
    exports: ['postEntry', 'getBalance'],
    inboundCalls: [
      { slice: 'ledger_audit', symbols: ['getBalance'], relation: 'child' },
    ],
    capabilities: [
      {
        capability: 'post_entry',
        title: 'Post Journal Entry',
        slice: 'ledger_core',
        summary: 'Validates and commits balanced debit/credit entries.',
        intentions: ['record-financial-events'],
        exports: ['postEntry'],
        calls: [{ slice: 'finance_root', symbols: ['getFiscalPeriod'] }],
        isPlanOnly: false,
        filePath: 'aquila-slices/ledger_core/capabilities/post_entry.md',
        flowMarkdown: '- Validates `amount > 0`.\n- Persists **balanced** rows.',
        rulesMarkdown: 'Rejects unbalanced entries with `ERR_UNBALANCED`.',
        interfaceMarkdown: '```ts\nexport function postEntry(id: string): void;\n```',
      },
    ],
    domainMarkdown: 'Handles **core accounting** invariants.\n\n| Rule | Enforcement |\n| --- | --- |\n| Zero-sum | Strict |',
    capabilitiesMarkdown: '',
    databaseMarkdown: '',
    dbTables: [
      {
        name: 'ledger_entries',
        description: 'Stores journal line items.',
        prefixMatch: true,
        columns: [
          {
            name: 'id',
            type: 'uuid',
            constraints: 'PRIMARY KEY',
            description: 'Entry identifier',
          },
          {
            name: 'amount_cents',
            type: 'bigint',
            constraints: 'NOT NULL',
            description: 'Signed amount in cents',
          },
        ],
      },
      {
        name: 'bad_audit_log',
        description: 'Mismatched prefix table.',
        prefixMatch: false,
        columns: [],
      },
    ],
    nfrMarkdown: '',
    nfrItems: [
      { category: 'Consistency', text: 'All postings run inside a serializable transaction.' },
    ],
    workStatus: {
      hasUpcoming: true,
      topStatus: 'queue',
      directCount: 2,
      descendantCount: 1,
      totalActiveCount: 3,
      directOrderIds: ['2026-11-25-01'],
      descendantOrderIds: ['2026-11-25-02'],
      hasDirectPlan: false,
      descendantPlanSlices: [],
    },
    ...overrides,
  };
}

const sampleAllSlices: SliceNode[] = [
  makeSlice({
    slice: 'finance_root',
    parent: null,
    children: ['ledger_core', 'ledger_reporting'],
    summary: 'Root financial domain.',
  }),
  makeSlice(),
  makeSlice({
    slice: 'ledger_reporting',
    parent: 'finance_root',
    children: [],
    summary: 'Streams ledger events to read models.',
  }),
  makeSlice({
    slice: 'ledger_audit',
    parent: 'ledger_core',
    children: [],
    summary: 'Tracks immutable audit trails for entries.',
  }),
];

const sampleLibraries: LibrarySpec[] = [
  {
    library: 'aquila_schema',
    folder: 'aquila-libraries/aquila_schema',
    filePath: 'aquila-libraries/aquila_schema/aquila-library-aquila_schema.md',
    summary: 'Canonical Aquila TypeScript model contracts.',
    scope: 'universal',
    libraries: [],
    exports: ['SliceNode', 'Diagnostic'],
    policy: { preset: 'fully-automated', instructions: [] },
    activePlan: false,
    purposeMarkdown: '',
    apiMarkdown: '',
    nfrMarkdown: '',
    nfrItems: [],
  },
];

const sampleDiagnostics: Diagnostic[] = [
  {
    severity: 'warning',
    code: 'PLAN_ACTIVE',
    entity: 'slice:ledger_core',
    message: 'Slice has active queued work.',
  },
  {
    severity: 'error',
    code: 'MISSING_EXPORT',
    entity: 'capability:ledger_core/post_entry',
    message: 'Export postEntry missing from barrel.',
  },
  {
    severity: 'error',
    code: 'UNRELATED_SLICE',
    entity: 'slice:ledger_core_extra',
    message: 'Should NOT appear for ledger_core.',
  },
  {
    severity: 'warning',
    code: 'UNRELATED_CAP',
    entity: 'capability:ledger_audit/scan',
    message: 'Should NOT appear for ledger_core.',
  },
];

describe('SliceInspectorPanel', () => {
  it('renders Slice Internals by default and switches to Tech Specifications tab', () => {
    const slice = makeSlice();
    render(
      <SliceInspectorPanel
        slice={slice}
        allSlices={sampleAllSlices}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
        onClose={vi.fn()}
      />,
    );

    const internalsTab = screen.getByRole('tab', { name: 'Slice Internals' });
    const techTab = screen.getByRole('tab', { name: 'Tech Specifications' });

    expect(internalsTab).toHaveAttribute('aria-selected', 'true');
    expect(techTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('slice-internals-view')).toBeInTheDocument();
    expect(screen.getByText('Manages double-entry journal postings and balances.')).toBeInTheDocument();

    fireEvent.click(techTab);

    expect(techTab).toHaveAttribute('aria-selected', 'true');
    expect(internalsTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByTestId('tech-specifications-view')).toBeInTheDocument();
  });

  it('respects initialTab="tech-specs" and resets when slice or initialTab changes', () => {
    const slice = makeSlice();
    const { rerender } = render(
      <SliceInspectorPanel
        slice={slice}
        allSlices={sampleAllSlices}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
        initialTab="tech-specs"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByTestId('tech-specifications-view')).toBeInTheDocument();

    rerender(
      <SliceInspectorPanel
        slice={makeSlice({ slice: 'ledger_audit', parent: 'ledger_core' })}
        allSlices={sampleAllSlices}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
        initialTab="internals"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByTestId('slice-internals-view')).toBeInTheDocument();
  });

  it('renders header policy, parent link, sprout button, close button, and handles Escape', () => {
    const onClose = vi.fn();
    const onSelectSlice = vi.fn();
    const onOpenSliceWork = vi.fn();
    const slice = makeSlice();

    render(
      <SliceInspectorPanel
        slice={slice}
        allSlices={sampleAllSlices}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
        onClose={onClose}
        onSelectSlice={onSelectSlice}
        onOpenSliceWork={onOpenSliceWork}
      />,
    );

    expect(screen.getByRole('heading', { name: 'ledger_core' })).toBeInTheDocument();
    expect(screen.getByText('migration-gated')).toBeInTheDocument();
    expect(screen.getByText('Always generate reversible SQL migrations.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Parent:\s*finance_root/i }));
    expect(onSelectSlice).toHaveBeenCalledWith('finance_root');

    fireEvent.click(screen.getByRole('button', { name: /Open upcoming work/i }));
    expect(onOpenSliceWork).toHaveBeenCalledWith('ledger_core');

    fireEvent.click(screen.getByRole('button', { name: 'Close inspector' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('expands capability cards to show markdown details and supports child/connection navigation', () => {
    const onSelectSlice = vi.fn();
    const slice = makeSlice();

    render(
      <SliceInspectorPanel
        slice={slice}
        allSlices={sampleAllSlices}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
        onClose={vi.fn()}
        onSelectSlice={onSelectSlice}
      />,
    );

    const capButton = screen.getByRole('button', { name: /Post Journal Entry/i });
    expect(capButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Flow & Payloads')).not.toBeInTheDocument();

    fireEvent.click(capButton);

    expect(capButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Flow & Payloads')).toBeInTheDocument();
    expect(screen.getByText('Rules & Edge Cases')).toBeInTheDocument();
    expect(screen.getByText('Interface & Host Glue')).toBeInTheDocument();
    expect(screen.getByText('ERR_UNBALANCED')).toBeInTheDocument();

    // Children slices section shows child summary from allSlices
    const childrenSection = screen.getByRole('region', { name: /Children Slices/i });
    expect(within(childrenSection).getByText('Tracks immutable audit trails for entries.')).toBeInTheDocument();
    fireEvent.click(within(childrenSection).getByRole('button', { name: /ledger_audit/i }));
    expect(onSelectSlice).toHaveBeenCalledWith('ledger_audit');

    // Family connections show outbound resolved parent & sibling, and inbound child
    const connectionsSection = screen.getByRole('region', { name: 'Family Connections' });
    expect(within(connectionsSection).getByText('parent')).toBeInTheDocument();
    expect(within(connectionsSection).getByText('sibling')).toBeInTheDocument();
    expect(within(connectionsSection).getByText('child')).toBeInTheDocument();
    expect(within(connectionsSection).getByText('publishEvent')).toBeInTheDocument();
    expect(within(connectionsSection).getByText('getBalance')).toBeInTheDocument();
  });

  it('displays graceful empty states when slice has 0 capabilities, 0 children, 0 calls, and no upcoming work', () => {
    const emptySlice = makeSlice({
      slice: 'isolated_slice',
      parent: null,
      children: [],
      calls: [],
      inboundCalls: [],
      capabilities: [],
      domainMarkdown: '',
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
    });

    render(
      <SliceInspectorPanel
        slice={emptySlice}
        allSlices={[emptySlice]}
        libraries={[]}
        diagnostics={[]}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Root slice')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Open upcoming work/i })).not.toBeInTheDocument();
    expect(screen.getByText('No capabilities declared.')).toBeInTheDocument();
    expect(screen.getByText('No child slices.')).toBeInTheDocument();
    expect(screen.getByText('No family connections (0 outbound, 0 inbound calls).')).toBeInTheDocument();
  });
});

describe('TechSpecificationsView', () => {
  it('renders db_prefix, structured DB tables with prefix match badges, NFRs, libraries, and filtered diagnostics', () => {
    const slice = makeSlice();
    render(
      <TechSpecificationsView
        slice={slice}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
      />,
    );

    expect(screen.getByText('db_prefix: ledger_')).toBeInTheDocument();
    expect(screen.getByText('ledger_entries')).toBeInTheDocument();
    expect(screen.getByText('Prefix match')).toBeInTheDocument();
    expect(screen.getByText('bad_audit_log')).toBeInTheDocument();
    expect(screen.getByText('Prefix mismatch')).toBeInTheDocument();
    expect(screen.getByText('amount_cents')).toBeInTheDocument();
    expect(screen.getByText('PRIMARY KEY')).toBeInTheDocument();

    // NFRs
    expect(screen.getByText('Consistency:')).toBeInTheDocument();
    expect(
      screen.getByText('All postings run inside a serializable transaction.'),
    ).toBeInTheDocument();

    // Libraries (1 resolved, 1 unresolved)
    expect(screen.getByText('aquila_schema')).toBeInTheDocument();
    expect(screen.getByText('universal')).toBeInTheDocument();
    expect(screen.getByText('SliceNode')).toBeInTheDocument();
    expect(screen.getByText('missing_lib')).toBeInTheDocument();
    expect(screen.getByText('Unresolved')).toBeInTheDocument();

    // Diagnostics filtered strictly to ledger_core and capability:ledger_core/*
    expect(screen.getByText('Slice Diagnostics (2)')).toBeInTheDocument();
    expect(screen.getByText('PLAN_ACTIVE')).toBeInTheDocument();
    expect(screen.getByText('MISSING_EXPORT')).toBeInTheDocument();
    expect(screen.queryByText('UNRELATED_SLICE')).not.toBeInTheDocument();
    expect(screen.queryByText('UNRELATED_CAP')).not.toBeInTheDocument();
  });

  it('renders stateless empty states, raw markdown fallbacks, and zero-diagnostics state', () => {
    const statelessSlice = makeSlice({
      slice: 'ui_only',
      db_prefix: null,
      dbTables: [],
      databaseMarkdown: 'None',
      nfrItems: [],
      nfrMarkdown: '- **Latency:** Render under 16ms.',
      libraries: [],
    });

    render(
      <TechSpecificationsView
        slice={statelessSlice}
        libraries={sampleLibraries}
        diagnostics={sampleDiagnostics}
      />,
    );

    expect(screen.getByText('Stateless (db_prefix: null)')).toBeInTheDocument();
    expect(screen.getByText('Latency:')).toBeInTheDocument();
    expect(screen.getByText('Render under 16ms.')).toBeInTheDocument();
    expect(screen.getByText('No diagnostics for this slice.')).toBeInTheDocument();

    // Two "None" blocks: Database & Referenced Libraries
    expect(screen.getAllByText('None')).toHaveLength(2);
  });

  it('renders raw databaseMarkdown when no structured tables were extracted and shows None for empty NFRs', () => {
    const fallbackDbSlice = makeSlice({
      slice: 'raw_db_slice',
      db_prefix: 'raw_',
      dbTables: [],
      databaseMarkdown: 'Uses custom `raw_events` append log.',
      nfrItems: [],
      nfrMarkdown: '',
      libraries: [],
    });

    render(
      <TechSpecificationsView
        slice={fallbackDbSlice}
        libraries={[]}
        diagnostics={[]}
      />,
    );

    expect(screen.getByText('db_prefix: raw_')).toBeInTheDocument();
    expect(screen.getByText('raw_events')).toBeInTheDocument();
    expect(screen.getAllByText('None')).toHaveLength(2);
  });
});
