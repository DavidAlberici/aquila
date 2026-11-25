// @aquila-slice repo_scanner

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, expectTypeOf, it } from 'vitest';
import type { LayoutPositions } from '../../aquila-libraries/aquila_schema/index.js';
import * as repoScanner from './index.js';
import {
  formatDiagnosticsReport,
  lintRepository,
  readLayoutPositions,
  resolveScanPaths,
  scanRepository,
  writeLayoutPositions,
  type LintResult,
  type ScanPaths,
} from './index.js';
import { parseYaml } from './yaml-parser.js';

const tempDirs: string[] = [];

function makeTempDir(prefix = 'aquila-repo-scanner-'): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function writeText(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function createSliceFiles(
  repoDir: string,
  sliceName: string,
  frontmatterYaml: string,
  sections?: Partial<{
    domain: string;
    capabilities: string;
    database: string;
    nfr: string;
  }>,
  options?: { planOnly?: boolean },
): void {
  const fileName = options?.planOnly
    ? `aquila-slice-${sliceName}-plan.md`
    : `aquila-slice-${sliceName}.md`;
  const body = [
    `# Aquila Slice: \`${sliceName}\``,
    '',
    '## Domain & Intent',
    sections?.domain ?? `${sliceName} domain.`,
    '',
    '## Capabilities',
    sections?.capabilities ?? '- Sample capability',
    '',
    '## Database',
    sections?.database ?? 'None.',
    '',
    '## Non-Functional Requirements',
    sections?.nfr ?? '- **Performance:** Fast.',
  ].join('\n');

  writeText(
    path.join(repoDir, 'aquila-slices', sliceName, fileName),
    `---\n${frontmatterYaml.trim()}\n---\n\n${body}\n`,
  );
}

function createCapabilityFile(
  repoDir: string,
  sliceName: string,
  capSlug: string,
  frontmatterYaml: string,
  options?: { planOnly?: boolean; omitHeading?: string },
): void {
  const fileName = options?.planOnly ? `${capSlug}-plan.md` : `${capSlug}.md`;
  const parts = [`# Capability: ${capSlug}`, ''];
  if (options?.omitHeading !== 'Flow & Payloads') {
    parts.push('## Flow & Payloads', '1. Flow step.', '');
  }
  if (options?.omitHeading !== 'Rules & Edge Cases') {
    parts.push('## Rules & Edge Cases', '- Rule one.', '');
  }
  if (options?.omitHeading !== 'Interface & Host Glue') {
    parts.push('## Interface & Host Glue', '```ts\nexport function run(): void;\n```', '');
  }

  writeText(
    path.join(repoDir, 'aquila-slices', sliceName, 'capabilities', fileName),
    `---\n${frontmatterYaml.trim()}\n---\n\n${parts.join('\n')}`,
  );
}

function createLibraryFile(
  repoDir: string,
  libName: string,
  frontmatterYaml: string,
  options?: { planOnly?: boolean; omitHeading?: string },
): void {
  const fileName = options?.planOnly
    ? `aquila-library-${libName}-plan.md`
    : `aquila-library-${libName}.md`;
  const parts = [`# Aquila Library: \`${libName}\``, ''];
  if (options?.omitHeading !== 'Purpose') {
    parts.push('## Purpose', 'Shared utility.', '');
  }
  if (options?.omitHeading !== 'Exposed API & Usage') {
    parts.push('## Exposed API & Usage', '`helper()`', '');
  }
  if (options?.omitHeading !== 'Non-Functional Requirements') {
    parts.push('## Non-Functional Requirements', '- **Determinism:** Pure.', '');
  }

  writeText(
    path.join(repoDir, 'aquila-libraries', libName, fileName),
    `---\n${frontmatterYaml.trim()}\n---\n\n${parts.join('\n')}`,
  );
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('repo_scanner public barrel exports', () => {
  it('exports only the union of capability runtime symbols and types', () => {
    expect(Object.keys(repoScanner).sort()).toEqual([
      'formatDiagnosticsReport',
      'lintRepository',
      'readLayoutPositions',
      'resolveScanPaths',
      'scanRepository',
      'writeLayoutPositions',
    ]);

    expectTypeOf<ScanPaths>().toMatchTypeOf<{
      repoRoot: string;
      slicesDir: string;
      librariesDir: string | null;
      intentionsFile: string | null;
      queueDir: string | null;
    }>();
    expectTypeOf<LintResult['ok']>().toEqualTypeOf<boolean>();
  });
});

describe('yaml-parser', () => {
  it('parses scalars, quotes, comments, flow lists, nested objects, and object arrays', () => {
    const parsed = parseYaml(`
# Leading comment
slice: repo_scanner # trailing comment
summary: "Value with # hash and \\"quotes\\""
single_quoted: 'It''s fine # not a comment'
parent: null
tilde_null: ~
enabled: true
disabled: false
count: 42
ratio: -3.5
empty_list: []
inline_list: [alpha, "beta, gamma", 7]
empty_obj: {}
inline_obj: { a: 1, b: "two" }
calls:
  - slice: sibling_slice
    symbols:
      - doThing
      - otherThing
  - slice: parent_slice
    symbols: [getContext]
policy:
  preset: migration-gated
  instructions:
    - "Guard migrations carefully."
    - 'Second rule'
literal_block: |-
  line one
  line two
`);

    expect(parsed.slice).toBe('repo_scanner');
    expect(parsed.summary).toBe('Value with # hash and "quotes"');
    expect(parsed.single_quoted).toBe("It's fine # not a comment");
    expect(parsed.parent).toBeNull();
    expect(parsed.tilde_null).toBeNull();
    expect(parsed.enabled).toBe(true);
    expect(parsed.disabled).toBe(false);
    expect(parsed.count).toBe(42);
    expect(parsed.ratio).toBe(-3.5);
    expect(parsed.empty_list).toEqual([]);
    expect(parsed.inline_list).toEqual(['alpha', 'beta, gamma', 7]);
    expect(parsed.empty_obj).toEqual({});
    expect(parsed.inline_obj).toEqual({ a: 1, b: 'two' });
    expect(parsed.calls).toEqual([
      { slice: 'sibling_slice', symbols: ['doThing', 'otherThing'] },
      { slice: 'parent_slice', symbols: ['getContext'] },
    ]);
    expect(parsed.policy).toEqual({
      preset: 'migration-gated',
      instructions: ['Guard migrations carefully.', 'Second rule'],
    });
    expect(parsed.literal_block).toBe('line one\nline two');
  });
});

describe('resolveScanPaths & monorepo queue discovery', () => {
  it('resolves repo roots, direct aquila-slices paths, and throws on missing path', () => {
    const repo = makeTempDir();
    createSliceFiles(
      repo,
      'alpha',
      'slice: alpha\nsummary: "Alpha"\nparent: null\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    writeText(path.join(repo, 'aquila-intentions.md'), '---\nintentions: []\n---\n');
    createLibraryFile(
      repo,
      'shared_lib',
      'library: shared_lib\nsummary: "Lib"\nscope: universal\nlibraries: []\nexports: []\npolicy:\n  preset: fully-automated',
    );

    const fromRoot = resolveScanPaths(repo);
    expect(fromRoot.repoRoot).toBe(path.resolve(repo));
    expect(fromRoot.slicesDir).toBe(path.join(repo, 'aquila-slices'));
    expect(fromRoot.librariesDir).toBe(path.join(repo, 'aquila-libraries'));
    expect(fromRoot.intentionsFile).toBe(path.join(repo, 'aquila-intentions.md'));
    expect(fromRoot.queueDir).toBeNull();

    const fromSlices = resolveScanPaths(path.join(repo, 'aquila-slices'));
    expect(fromSlices.repoRoot).toBe(path.resolve(repo));
    expect(fromSlices.slicesDir).toBe(path.join(repo, 'aquila-slices'));
    expect(fromSlices.librariesDir).toBe(path.join(repo, 'aquila-libraries'));

    expect(() => resolveScanPaths(path.join(repo, 'does-not-exist'))).toThrow(/does not exist/i);
  });

  it('walks up to 3 parent directories for monorepo queue discovery and stops at 3', () => {
    const mono = makeTempDir();
    const queueRoot = path.join(mono, 'agentic-development', 'development-queue');
    fs.mkdirSync(path.join(queueRoot, 'queue'), { recursive: true });

    // Depth 3: mono/a/b/pkg -> 3 parents up is mono (found!)
    const pkgDepth3 = path.join(mono, 'a', 'b', 'pkg');
    fs.mkdirSync(path.join(pkgDepth3, 'aquila-slices'), { recursive: true });
    expect(resolveScanPaths(pkgDepth3).queueDir).toBe(queueRoot);

    // Depth 4: mono/a/b/c/pkg -> 3 parents up is mono/a (NOT found!)
    const pkgDepth4 = path.join(mono, 'a', 'b', 'c', 'pkg');
    fs.mkdirSync(path.join(pkgDepth4, 'aquila-slices'), { recursive: true });
    expect(resolveScanPaths(pkgDepth4).queueDir).toBeNull();
  });

  it('handles missing optional folders gracefully without throwing', () => {
    const emptyRepo = makeTempDir();
    const model = scanRepository(emptyRepo);
    expect(model.slices).toEqual([]);
    expect(model.libraries).toEqual([]);
    expect(model.intentions).toEqual([]);
    expect(model.queue).toEqual({ hasQueueDir: false, items: [] });
    expect(model.diagnostics).toEqual([]);
    expect(model.meta.hasIntentionsCatalog).toBe(false);
    expect(model.meta.hasQueueDir).toBe(false);
  });
});

describe('scanRepository DB/NFR extraction, active plans, and path normalization', () => {
  it('parses DB tables (markdown table, bullets, SQL DDL), NFR items, and ignores promoted *-plan.md capabilities', () => {
    const repo = makeTempDir();
    createSliceFiles(
      repo,
      'ledger',
      `
slice: ledger
summary: "Financial ledger."
parent: null
children: []
calls: []
libraries: []
db_prefix: ledge_
policy:
  preset: migration-gated
`,
      {
        database: [
          '### `ledge_accounts` — Chart of accounts',
          '| Column | Type | Constraints | Description |',
          '| --- | --- | --- | --- |',
          '| `id` | `uuid` | PK, NOT NULL | Account ID |',
          '',
          '### `ledge_entries`',
          '- `entry_id` (`uuid`, PK) — Entry primary key',
          '',
          '```sql',
          'CREATE TABLE ledge_balances (account_id uuid NOT NULL, amount bigint);',
          '```',
        ].join('\n'),
        nfr: [
          '- **Consistency:** Serializable transactions.',
          '- **Latency:** Under 20ms p99.',
        ].join('\n'),
      },
    );

    // Both promoted .md and stale -plan.md exist for `post_entry`
    createCapabilityFile(
      repo,
      'ledger',
      'post_entry',
      `
capability: post_entry
title: "Post Entry"
slice: ledger
summary: "Posts balanced entry."
intentions: [manage-ledger]
exports: [postEntry]
calls: []
`,
    );
    createCapabilityFile(
      repo,
      'ledger',
      'post_entry',
      `
capability: post_entry
title: "Stale Plan"
slice: ledger
summary: "Should be ignored in favor of promoted .md."
intentions: [stale-intention]
exports: [staleFn]
calls: []
`,
      { planOnly: true },
    );

    const model = scanRepository(repo);
    expect(model.slices).toHaveLength(1);
    const ledger = model.slices[0];

    expect(ledger.filePath).toBe('aquila-slices/ledger/aquila-slice-ledger.md');
    expect(ledger.filePath).not.toContain('\\');
    expect(ledger.isPlanOnly).toBe(false);
    expect(ledger.activePlans).toEqual(['capabilities/post_entry-plan.md']);
    expect(ledger.capabilities).toHaveLength(1);
    expect(ledger.capabilities[0].title).toBe('Post Entry');
    expect(ledger.exports).toEqual(['postEntry']);
    expect(ledger.workStatus.hasDirectPlan).toBe(true);
    expect(ledger.workStatus.topStatus).toBe('plan-only');

    expect(ledger.dbTables.map((t) => t.name)).toEqual([
      'ledge_accounts',
      'ledge_entries',
      'ledge_balances',
    ]);
    expect(ledger.dbTables.every((t) => t.prefixMatch)).toBe(true);
    expect(ledger.nfrItems).toEqual([
      { category: 'Consistency', text: 'Serializable transactions.' },
      { category: 'Latency', text: 'Under 20ms p99.' },
    ]);
  });
});

describe('v0.2 governance linting & family boundaries', () => {
  it('allows parent, child, and sibling calls and populates inboundCalls', () => {
    const repo = makeTempDir();
    writeText(
      path.join(repo, 'aquila-intentions.md'),
      `---\nintentions:\n  - id: core-flow\n    title: "Core Flow"\n    summary: "Core"\n---\n# Intentions\n## Vision & Notes\nTest.\n`,
    );

    createSliceFiles(
      repo,
      'parent_box',
      'slice: parent_box\nsummary: "Parent"\nparent: null\nchildren: [child_a, child_b]\ncalls:\n  - slice: child_a\n    symbols: [runA]\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    createCapabilityFile(
      repo,
      'parent_box',
      'orchestrate',
      'capability: orchestrate\ntitle: "Orchestrate"\nslice: parent_box\nsummary: "Orchestrates"\nintentions: [core-flow]\nexports: [getParentCtx]\ncalls:\n  - slice: child_a\n    symbols: [runA]',
    );

    createSliceFiles(
      repo,
      'child_a',
      'slice: child_a\nsummary: "Child A"\nparent: parent_box\nchildren: []\ncalls:\n  - slice: child_b\n    symbols: [runB]\n  - slice: parent_box\n    symbols: [getParentCtx]\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    createCapabilityFile(
      repo,
      'child_a',
      'do_a',
      'capability: do_a\ntitle: "Do A"\nslice: child_a\nsummary: "A"\nintentions: [core-flow]\nexports: [runA]\ncalls:\n  - slice: child_b\n    symbols: [runB]',
    );

    createSliceFiles(
      repo,
      'child_b',
      'slice: child_b\nsummary: "Child B"\nparent: parent_box\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    createCapabilityFile(
      repo,
      'child_b',
      'do_b',
      'capability: do_b\ntitle: "Do B"\nslice: child_b\nsummary: "B"\nintentions: [core-flow]\nexports: [runB]\ncalls: []',
    );

    const lint = lintRepository(repo);
    expect(lint.ok).toBe(true);
    expect(lint.errors).toBe(0);
    expect(lint.warnings).toBe(0);

    const byName = new Map(lint.model.slices.map((s) => [s.slice, s]));
    expect(byName.get('parent_box')!.calls[0].relation).toBe('child');
    expect(byName.get('child_a')!.calls.map((c) => c.relation)).toEqual(['sibling', 'parent']);
    expect(byName.get('child_b')!.inboundCalls).toEqual([
      { slice: 'child_a', symbols: ['runB'], relation: 'sibling' },
    ]);
  });

  it('detects all 21 v0.2 lint diagnostic codes', () => {
    const repo = makeTempDir();
    writeText(
      path.join(repo, 'aquila-intentions.md'),
      `---\nintentions:\n  - id: known-goal\n    title: "Known Goal"\n    summary: "Known"\n---\n`,
    );

    const longSummary = 'x'.repeat(305);

    // Library missing heading + long summary
    createLibraryFile(
      repo,
      'broken_lib',
      `library: broken_lib\nsummary: "${longSummary}"\nscope: universal\nlibraries: []\nexports: []\npolicy:\n  preset: fully-automated`,
      { omitHeading: 'Purpose' },
    );

    // Slice alpha: missing heading, long summary, slice name mismatch, invalid policy, invalid db_prefix, table prefix mismatch, missing library, missing child, self call, missing call target, unknown symbol, capability call/symbol errors, missing intentions, capability slice mismatch, uncatalogued intention
    writeText(
      path.join(repo, 'aquila-slices', 'alpha_dir', 'aquila-slice-alpha_dir.md'),
      `---
slice: alpha_renamed
summary: "${longSummary}"
parent: ghost_parent
children: [ghost_child]
calls:
  - slice: alpha_renamed
    symbols: []
  - slice: ghost_target
    symbols: []
  - slice: cousin_leaf
    symbols: [missingSym]
libraries: [missing_lib]
db_prefix: bad_
policy:
  preset: bogus-preset
---

## Domain & Intent
Domain.

## Capabilities
Caps.

## Database
### \`wrong_table\`
- \`id\` (\`uuid\`) — PK
`,
    );
    createCapabilityFile(
      repo,
      'alpha_dir',
      'bad_cap',
      `capability: bad_cap
title: "Bad Cap"
slice: other_slice
summary: "${longSummary}"
intentions: []
exports: [alphaExport]
calls:
  - slice: not_in_slice_calls
    symbols: []
  - slice: cousin_leaf
    symbols: [notInSliceCalls]`,
      { omitHeading: 'Rules & Edge Cases' },
    );

    // Slice beta_dup + gamma_dup: duplicate db_prefix + asymmetric parent/child + hierarchy cycle + uncatalogued intention
    createSliceFiles(
      repo,
      'beta_dup',
      'slice: beta_dup\nsummary: "Beta"\nparent: gamma_dup\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: dupes_\npolicy:\n  preset: fully-automated',
    );
    createCapabilityFile(
      repo,
      'beta_dup',
      'beta_cap',
      'capability: beta_cap\ntitle: "Beta"\nslice: beta_dup\nsummary: "Ok"\nintentions: [uncatalogued-slug]\nexports: []\ncalls: []',
    );

    createSliceFiles(
      repo,
      'gamma_dup',
      'slice: gamma_dup\nsummary: "Gamma"\nparent: beta_dup\nchildren: [beta_dup, cousin_leaf]\ncalls: []\nlibraries: []\ndb_prefix: dupes_\npolicy:\n  preset: fully-automated',
    );

    createSliceFiles(
      repo,
      'cousin_leaf',
      'slice: cousin_leaf\nsummary: "Cousin"\nparent: gamma_dup\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    createCapabilityFile(
      repo,
      'cousin_leaf',
      'leaf_cap',
      'capability: leaf_cap\ntitle: "Leaf"\nslice: cousin_leaf\nsummary: "Leaf"\nintentions: [known-goal]\nexports: [realSym]\ncalls: []',
    );

    // Also create a slice whose child disagrees on parent for asymmetric child->parent check
    createSliceFiles(
      repo,
      'asym_parent',
      'slice: asym_parent\nsummary: "Asym"\nparent: null\nchildren: [beta_dup]\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );

    const model = scanRepository(repo);
    const codes = new Set(model.diagnostics.map((d) => d.code));

    const expected21Codes = [
      'MISSING_HEADING',
      'SUMMARY_TOO_LONG',
      'SLICE_NAME_MISMATCH',
      'INVALID_POLICY_PRESET',
      'INVALID_DB_PREFIX',
      'TABLE_PREFIX_MISMATCH',
      'DUPLICATE_DB_PREFIX',
      'MISSING_PARENT',
      'MISSING_CHILD',
      'ASYMMETRIC_PARENT_CHILD',
      'HIERARCHY_CYCLE',
      'MISSING_LIBRARY',
      'SELF_CALL',
      'MISSING_CALL_TARGET',
      'COUSIN_CALL_VIOLATION',
      'UNKNOWN_IMPORTED_SYMBOL',
      'CAPABILITY_CALL_NOT_IN_SLICE',
      'CAPABILITY_SYMBOL_NOT_IN_SLICE',
      'MISSING_INTENTIONS',
      'CAPABILITY_SLICE_MISMATCH',
      'UNCATALOGUED_INTENTION',
    ];

    for (const code of expected21Codes) {
      expect(codes, `Expected diagnostic code ${code}`).toContain(code);
    }
  });
});

describe('queue sprouts & -plan.md lock propagation', () => {
  it('propagates direct and descendant work orders and active plans into slice.workStatus', () => {
    const repo = makeTempDir();
    createSliceFiles(
      repo,
      'parent_slice',
      'slice: parent_slice\nsummary: "Parent"\nparent: null\nchildren: [child_slice, plan_child]\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    createSliceFiles(
      repo,
      'child_slice',
      'slice: child_slice\nsummary: "Child"\nparent: parent_slice\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );
    createSliceFiles(
      repo,
      'plan_child',
      'slice: plan_child\nsummary: "Plan child"\nparent: parent_slice\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: null\npolicy:\n  preset: plan-gated',
      undefined,
      { planOnly: true },
    );

    writeText(
      path.join(repo, 'agentic-development', 'development-queue', 'queue', '2026-11-25-01-queued.md'),
      `# Work Order: Queued Work\n\n## Queue Metadata\n- **ID:** \`2026-11-25-01-queued\`\n- **Target Slices:** \`parent_slice\`\n\n## 1. Objective & Context\nQueued item.\n`,
    );
    writeText(
      path.join(
        repo,
        'agentic-development',
        'development-queue',
        'human-in-the-loop',
        '2026-11-25-02-hitl.md',
      ),
      `# Work Order: [APPROVAL_NEEDED] HITL Child\n\n## Queue Metadata\n- **ID:** \`2026-11-25-02-hitl\`\n- **Target Slices:** \`child_slice\`\n\n## 1. Objective & Context\nNeeds approval.\n`,
    );
    writeText(
      path.join(
        repo,
        'agentic-development',
        'development-queue',
        'completed',
        '2026-11-24-00-done.md',
      ),
      `# Work Order: Done\n\n## Queue Metadata\n- **ID:** \`2026-11-24-00-done\`\n- **Target Slices:** \`parent_slice\`\n`,
    );

    const model = scanRepository(repo);
    const byName = new Map(model.slices.map((s) => [s.slice, s]));
    const parent = byName.get('parent_slice')!;
    const child = byName.get('child_slice')!;
    const planChild = byName.get('plan_child')!;

    expect(parent.workStatus.hasUpcoming).toBe(true);
    expect(parent.workStatus.topStatus).toBe('human-in-the-loop');
    expect(parent.workStatus.directCount).toBe(1);
    expect(parent.workStatus.descendantCount).toBe(1);
    expect(parent.workStatus.totalActiveCount).toBe(2);
    expect(parent.workStatus.directOrderIds).toEqual(['2026-11-25-01-queued']);
    expect(parent.workStatus.descendantOrderIds).toEqual(['2026-11-25-02-hitl']);
    expect(parent.workStatus.descendantPlanSlices).toEqual(['plan_child']);

    expect(child.workStatus.topStatus).toBe('human-in-the-loop');
    expect(planChild.isPlanOnly).toBe(true);
    expect(planChild.workStatus.topStatus).toBe('plan-only');
    expect(model.queue.items.find((i) => i.id === '2026-11-25-02-hitl')?.gateTag).toBe(
      'APPROVAL_NEEDED',
    );
    expect(model.meta.stats.queue.active).toBe(2);
    expect(model.meta.stats.queue.completed).toBe(1);
  });
});

describe('validate_governance', () => {
  it('keeps ok: true for warnings alone and sets ok: false on errors', () => {
    const warnRepo = makeTempDir();
    createSliceFiles(
      warnRepo,
      'warn_slice',
      'slice: warn_slice\nsummary: "Warn"\nparent: null\nchildren: []\ncalls: []\nlibraries: [missing_lib]\ndb_prefix: null\npolicy:\n  preset: fully-automated',
    );

    const warnResult = lintRepository(warnRepo);
    expect(warnResult.ok).toBe(true);
    expect(warnResult.errors).toBe(0);
    expect(warnResult.warnings).toBe(1);

    const warnReport = formatDiagnosticsReport(warnResult);
    expect(warnReport).toContain('PASS');
    expect(warnReport).toContain('[WARNING] MISSING_LIBRARY (slice:warn_slice):');

    const errRepo = makeTempDir();
    createSliceFiles(
      errRepo,
      'err_slice',
      'slice: err_slice\nsummary: "Err"\nparent: null\nchildren: []\ncalls: []\nlibraries: []\ndb_prefix: bad\npolicy:\n  preset: fully-automated',
    );

    const errResult = lintRepository(errRepo);
    expect(errResult.ok).toBe(false);
    expect(errResult.errors).toBeGreaterThan(0);

    const errReport = formatDiagnosticsReport(errResult);
    expect(errReport).toContain('FAIL');
    expect(errReport).toContain('[ERROR] INVALID_DB_PREFIX (slice:err_slice):');
  });
});

describe('manage_canvas_layout', () => {
  it('returns {} for missing or malformed files and sanitizes round-trip writes', () => {
    const repo = makeTempDir();
    expect(readLayoutPositions(repo)).toEqual({});

    // Malformed JSON
    writeText(path.join(repo, '.aquila-layout.json'), '{not valid json');
    expect(readLayoutPositions(repo)).toEqual({});

    // Non-object JSON
    writeText(path.join(repo, '.aquila-layout.json'), '["array"]');
    expect(readLayoutPositions(repo)).toEqual({});

    // Write with finite floats + NaN/Infinity
    const dirty: LayoutPositions = {
      root: {
        alpha: { x: 120.6, y: 240.2 },
        bad_nan: { x: Number.NaN, y: 10 },
        bad_inf: { x: 10, y: Number.POSITIVE_INFINITY },
      },
      'parent:alpha': {
        child_one: { x: -42.4, y: 88.8 },
      },
    };
    writeLayoutPositions(repo, dirty);

    const rawSaved = fs.readFileSync(path.join(repo, '.aquila-layout.json'), 'utf8');
    expect(rawSaved.endsWith('\n')).toBe(true);
    expect(rawSaved).toContain('  "root": {');

    expect(readLayoutPositions(repo)).toEqual({
      root: {
        alpha: { x: 121, y: 240 },
      },
      'parent:alpha': {
        child_one: { x: -42, y: 89 },
      },
    });
  });
});

describe('self-scan integration on packages/aquila-cli', () => {
  it('scans packages/aquila-cli cleanly with monorepo queue discovery and zero governance errors', () => {
    const cliPkgRoot = path.resolve(import.meta.dirname, '..', '..');
    const result = lintRepository(cliPkgRoot);

    expect(result.ok).toBe(true);
    expect(result.errors).toBe(0);
    expect(result.model.meta.hasIntentionsCatalog).toBe(true);
    expect(result.model.meta.hasQueueDir).toBe(true);
    expect(result.model.libraries.some((l) => l.library === 'aquila_schema')).toBe(true);
    expect(result.model.slices.some((s) => s.slice === 'repo_scanner')).toBe(true);
  });
});
