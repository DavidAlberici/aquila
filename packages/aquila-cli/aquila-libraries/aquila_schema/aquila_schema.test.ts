// @aquila-library aquila_schema

import { describe, expect, expectTypeOf, it } from 'vitest';
import * as aquilaSchema from './index.js';
import {
  AQUILA_VERSION,
  POLICY_PRESETS,
  type AquilaModel,
  type CallReference,
  type CapabilitySpec,
  type ConnectionTier,
  type DbColumnSpec,
  type DbTableSpec,
  type Diagnostic,
  type DiagnosticSeverity,
  type InboundCallReference,
  type IntentionEntry,
  type LayoutPositions,
  type LibrarySpec,
  type NfrItem,
  type NodePosition,
  type PolicyConfig,
  type PolicyPreset,
  type QueueSnapshot,
  type RepoMeta,
  type RepoStats,
  type SliceNode,
  type SliceWorkStatus,
  type WorkOrderGateTag,
  type WorkOrderItem,
  type WorkOrderStatus,
} from './index.js';

describe('aquila_schema constants and exports', () => {
  it('exposes the canonical Aquila v0.2 protocol version', () => {
    expect(AQUILA_VERSION).toBe('0.2.20261125');
  });

  it('exposes the four canonical policy presets in order', () => {
    expect(POLICY_PRESETS).toEqual([
      'fully-automated',
      'migration-gated',
      'plan-gated',
      'locked',
    ]);
    expect(POLICY_PRESETS).toHaveLength(4);
  });

  it('exposes only pure runtime constants from index.ts', () => {
    expect(Object.keys(aquilaSchema).sort()).toEqual([
      'AQUILA_VERSION',
      'POLICY_PRESETS',
    ]);
  });
});

describe('aquila_schema structural and type conformance', () => {
  it('accepts a complete canonical AquilaModel structure', () => {
    const column: DbColumnSpec = {
      name: 'id',
      type: 'uuid',
      constraints: 'PK, NOT NULL',
      description: 'Primary identifier',
    };

    const table: DbTableSpec = {
      name: 'alpha_items',
      description: 'Sample table',
      prefixMatch: true,
      columns: [column],
    };

    const nfr: NfrItem = {
      category: 'Performance',
      text: 'Completes in under 150ms.',
    };

    const callRef: CallReference = {
      slice: 'beta_slice',
      symbols: ['doBeta'],
      relation: 'sibling',
    };

    const inboundRef: InboundCallReference = {
      slice: 'gamma_slice',
      symbols: ['doAlpha'],
      relation: 'child',
    };

    const policy: PolicyConfig = {
      preset: 'fully-automated',
      instructions: ['Keep pure.'],
    };

    const capability: CapabilitySpec = {
      capability: 'run_alpha',
      title: 'Run Alpha',
      slice: 'alpha_slice',
      summary: 'Runs alpha capability.',
      intentions: ['explore-product-intentions'],
      exports: ['doAlpha'],
      calls: [{ slice: 'beta_slice', symbols: ['doBeta'] }],
      isPlanOnly: false,
      filePath: 'aquila-slices/alpha_slice/capabilities/run_alpha.md',
      flowMarkdown: '1. Run',
      rulesMarkdown: '- Rule',
      interfaceMarkdown: 'export function doAlpha(): void;',
    };

    const workStatus: SliceWorkStatus = {
      hasUpcoming: true,
      topStatus: 'in-progress',
      directCount: 1,
      descendantCount: 0,
      totalActiveCount: 1,
      directOrderIds: ['2026-11-25-01-sample'],
      descendantOrderIds: [],
      hasDirectPlan: false,
      descendantPlanSlices: [],
    };

    const slice: SliceNode = {
      slice: 'alpha_slice',
      folder: 'alpha_slice',
      filePath: 'aquila-slices/alpha_slice/aquila-slice-alpha_slice.md',
      summary: 'Alpha slice summary.',
      parent: null,
      children: ['gamma_slice'],
      calls: [callRef],
      libraries: ['aquila_schema'],
      db_prefix: 'alpha_',
      policy,
      isPlanOnly: false,
      activePlans: [],
      exports: ['doAlpha'],
      inboundCalls: [inboundRef],
      capabilities: [capability],
      domainMarkdown: 'Domain details',
      capabilitiesMarkdown: '- Run Alpha',
      databaseMarkdown: '### `alpha_items`',
      dbTables: [table],
      nfrMarkdown: '- **Performance:** Completes in under 150ms.',
      nfrItems: [nfr],
      workStatus,
    };

    const library: LibrarySpec = {
      library: 'aquila_schema',
      folder: 'aquila_schema',
      filePath: 'aquila-libraries/aquila_schema/aquila-library-aquila_schema.md',
      summary: 'Canonical schema.',
      scope: 'universal',
      libraries: [],
      exports: ['AQUILA_VERSION'],
      policy,
      activePlan: false,
      purposeMarkdown: 'Purpose',
      apiMarkdown: 'API',
      nfrMarkdown: 'NFR',
      nfrItems: [nfr],
    };

    const intention: IntentionEntry = {
      id: 'explore-product-intentions',
      title: 'Explore Product Intentions',
      summary: 'View product intentions.',
      source: 'catalog',
      capabilityCount: 1,
      enablingSlices: [{ slice: 'alpha_slice', capabilities: ['run_alpha'] }],
    };

    const workOrder: WorkOrderItem = {
      id: '2026-11-25-01-sample',
      fileName: '2026-11-25-01-sample.md',
      filePath: 'agentic-development/development-queue/in-progress/2026-11-25-01-sample.md',
      status: 'in-progress',
      gateTag: null,
      title: 'Sample Work Order',
      summary: 'Sample summary.',
      createdBy: 'aquila-cto',
      targetSlices: ['alpha_slice'],
      targetLibraries: ['aquila_schema'],
      dependsOn: null,
      resumeBranch: null,
      objectiveMarkdown: 'Objective',
      specsMarkdown: 'Specs',
      glueMarkdown: 'Glue',
      decisionsMarkdown: 'Decisions',
      receiptMarkdown: 'Receipt',
    };

    const queue: QueueSnapshot = {
      hasQueueDir: true,
      items: [workOrder],
    };

    const diagnostic: Diagnostic = {
      severity: 'warning',
      code: 'MISSING_HEADING',
      entity: 'slice:alpha_slice',
      message: 'Sample warning.',
    };

    const stats: RepoStats = {
      intentions: 1,
      slices: 1,
      rootSlices: 1,
      capabilities: 1,
      libraries: 1,
      dbTables: 1,
      queue: {
        total: 1,
        queue: 0,
        inProgress: 1,
        hitl: 0,
        completed: 0,
        active: 1,
      },
      errors: 0,
      warnings: 1,
    };

    const meta: RepoMeta = {
      aquilaVersion: AQUILA_VERSION,
      repoName: 'sample-repo',
      scannedRoot: '/tmp/sample-repo',
      slicesDir: '/tmp/sample-repo/aquila-slices',
      usedDefaultFallback: false,
      hasIntentionsCatalog: true,
      hasQueueDir: true,
      intentionsVisionMarkdown: 'Vision',
      generatedAt: '2026-11-25T12:00:00.000Z',
      stats,
    };

    const model: AquilaModel = {
      meta,
      intentions: [intention],
      slices: [slice],
      libraries: [library],
      queue,
      diagnostics: [diagnostic],
    };

    expect(model.meta.aquilaVersion).toBe(AQUILA_VERSION);
    expect(model.slices).toHaveLength(1);
    expect(model.libraries).toHaveLength(1);
    expect(model.queue.items[0].status).toBe('in-progress');
    expect(model.diagnostics[0].severity).toBe('warning');
  });

  it('conforms LayoutPositions, NodePosition, and union types', () => {
    const pos: NodePosition = { x: 120, y: 240 };
    const layout: LayoutPositions = {
      root: {
        alpha_slice: pos,
      },
      'parent:alpha_slice': {
        gamma_slice: { x: 40, y: 80 },
      },
    };

    expect(layout.root.alpha_slice).toEqual({ x: 120, y: 240 });
    expect(layout['parent:alpha_slice'].gamma_slice).toEqual({ x: 40, y: 80 });

    expectTypeOf<PolicyPreset>().toEqualTypeOf<
      'fully-automated' | 'migration-gated' | 'plan-gated' | 'locked'
    >();
    expectTypeOf<WorkOrderStatus>().toEqualTypeOf<
      'queue' | 'in-progress' | 'human-in-the-loop' | 'completed'
    >();
    expectTypeOf<WorkOrderGateTag>().toEqualTypeOf<'APPROVAL_NEEDED' | 'ERROR' | null>();
    expectTypeOf<DiagnosticSeverity>().toEqualTypeOf<'error' | 'warning'>();
    expectTypeOf<ConnectionTier>().toEqualTypeOf<1 | 2 | 3>();
  });
});
