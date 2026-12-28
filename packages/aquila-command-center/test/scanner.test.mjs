// Aquila 0.7 Command Center scanner & linter tests (zero dependencies; `npm test` -> `node --test test/`).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { scanRepository } from '../scanner/scan.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const MID = path.join(REPO, 'showcases', 'mid-size-commerce');
const BIG = path.join(REPO, 'showcases', 'big-size-enterprise');

function tmpCopy(src, { withFlow = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aq-scan-'));
  fs.cpSync(src, dir, {
    recursive: true,
    filter: (s) => (withFlow || !s.includes(`${path.sep}agentic-development`)) && !s.endsWith('aquila-map.html'),
  });
  return dir;
}

const codes = (model) => model.diagnostics.map((d) => d.code);
const write = (root, rel, content) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
};

test('showcases lint clean with Aquila Flow data', () => {
  for (const [dir, preset] of [
    [MID, 'solo-business'],
    [BIG, 'enterprise'],
  ]) {
    const m = scanRepository(dir);
    assert.equal(m.meta.aquilaVersion, '0.7.20261228');
    assert.deepEqual(m.diagnostics, [], `${dir} diagnostics`);
    assert.equal(m.meta.flowMode, 'flow');
    assert.equal(m.flow.preset, preset);
    assert.equal(m.flow.legacy, false);
    assert.ok(m.flow.agents.length >= 4);
    assert.ok(m.meta.stats.humanPending >= 1);
  }
  const mid = scanRepository(MID);
  assert.equal(mid.personas.length, 3);
  const guest = mid.personas.find((p) => p.persona === 'guest-shopper');
  assert.equal(guest.coverage, 'focus');
  const admin = mid.personas.find((p) => p.persona === 'store-merch-admin');
  assert.equal(admin.coverage, 'actor');
  const uc = mid.purposes.flatMap((p) => p.useCases).find((u) => u.id === 'govern-merchant-staff-roles');
  assert.deepEqual(uc.personas, ['store-merch-admin']);
  const audiences = mid.queueItems.filter((q) => q.queue === 'human' && q.status === 'pending').map((q) => q.audience).sort();
  assert.deepEqual(audiences, ['any', 'product', 'tech']);
});

test('core-only repository (no agentic-development/) reports zero Flow diagnostics', () => {
  const dir = tmpCopy(MID);
  const m = scanRepository(dir);
  assert.equal(m.meta.flowMode, 'core-only');
  assert.equal(m.flow.mode, 'core-only');
  assert.equal(m.queueItems.length, 0);
  assert.deepEqual(m.diagnostics, []);
  assert.equal(m.meta.stats.errors, 0);
  assert.equal(m.meta.stats.warnings, 0);
});

test('agentic-development/ without queues or legacy folders stays core-only', () => {
  const dir = tmpCopy(MID);
  write(dir, 'agentic-development/agentic-sessions-summary/2026-12-28.md', '# Session\n');
  const m = scanRepository(dir);
  assert.equal(m.meta.flowMode, 'core-only');
  assert.deepEqual(m.diagnostics, []);
});

test('legacy 0.6 development-queue/ is mapped with a migration hint', () => {
  const dir = tmpCopy(MID);
  write(
    dir,
    'agentic-development/development-queue/queue/2026-12-01-02-legacy-order.md',
    '# Work Order: Legacy\n\n## Queue Metadata\n- **Target Slices:** `cart_sessions`\n- **Target Libraries:** `none`\n- **Depends On:** `none`\n- **Resume Branch:** `none`\n\n## 1. Objective & Context\nLegacy.\n',
  );
  write(dir, 'agentic-development/development-queue/human-in-the-loop/2026-12-01-03-legacy-hitl.md', '# Work Order: HITL\n');
  const m = scanRepository(dir);
  assert.ok(codes(m).includes('LEGACY_FLOW_LAYOUT'));
  assert.equal(m.meta.stats.errors, 0);
  assert.equal(m.meta.flowMode, 'flow');
  assert.equal(m.flow.legacy, true);
  const legacy = m.queueItems.find((q) => q.id === '2026-12-01-02-legacy-order');
  assert.equal(legacy.queue, 'cteo');
  assert.equal(legacy.status, 'pending');
  assert.deepEqual(legacy.targetSlices, ['cart_sessions']);
  assert.equal(m.queueItems.find((q) => q.id === '2026-12-01-03-legacy-hitl').queue, 'human');
});

test('legacy cto-mailbox/ alone triggers the migration hint without a Flow tab', () => {
  const dir = tmpCopy(MID);
  write(dir, 'agentic-development/cto-mailbox/inbox/README.md', '# inbox\n');
  const m = scanRepository(dir);
  assert.deepEqual(codes(m), ['LEGACY_FLOW_LAYOUT']);
  assert.equal(m.meta.flowMode, 'core-only');
});

test('queue envelope linting catches invalid envelopes, targets, and concurrency', () => {
  const dir = tmpCopy(MID, { withFlow: true });
  const q = 'agentic-development/queues';
  // wrong `to` for folder + missing fields
  write(dir, `${q}/cteo/pending/2026-12-02-01-bad.md`, '---\nid: "2026-12-02-01-bad"\nfrom: "cto"\nto: "cto"\ntype: "work-order"\n---\n# Bad\n');
  // product may not message cteo
  write(
    dir,
    `${q}/cteo/pending/2026-12-02-02-forbidden.md`,
    '---\nid: "2026-12-02-02-forbidden"\nfrom: "product"\nto: "cteo"\ntype: "work-order"\nthread_id: "t"\nturn: 1\nmax_turns: 3\ncreated_at: "2026-12-02T10:00:00Z"\ntarget_slices: []\ntarget_libraries: []\ndepends_on: []\nresume_branch: "none"\n---\n# F\n',
  );
  // human queue without audience/reason/return_to
  write(
    dir,
    `${q}/human/pending/2026-12-02-03-hitl.md`,
    '---\nid: "2026-12-02-03-hitl"\nfrom: "cto"\nto: "human"\ntype: "hitl-escalation"\nthread_id: "t"\nturn: 1\nmax_turns: 3\ncreated_at: "2026-12-02T10:00:00Z"\n---\n# H\n',
  );
  // second in-progress item violates concurrency: 1
  write(
    dir,
    `${q}/cteo/in-progress/2026-12-02-04-second.md`,
    '---\nid: "2026-12-02-04-second"\nfrom: "cto"\nto: "cteo"\ntype: "work-order"\nthread_id: "t"\nturn: 1\nmax_turns: 3\ncreated_at: "2026-12-02T10:00:00Z"\ntarget_slices: ["cart_sessions"]\ntarget_libraries: []\ndepends_on: []\nresume_branch: "none"\n---\n# S\n',
  );
  // unknown queue folder
  write(dir, `${q}/ghost/pending/.gitkeep`, '');
  // circuit breaker pending
  write(
    dir,
    `${q}/cto/pending/2026-12-02-05-loop.md`,
    '---\nid: "2026-12-02-05-loop"\nfrom: "persona-qa"\nto: "cto"\ntype: "bug-report"\nthread_id: "t"\nturn: 4\nmax_turns: 3\ncreated_at: "2026-12-02T10:00:00Z"\n---\n# L\n',
  );
  const m = scanRepository(dir);
  const msgs = m.diagnostics.map((d) => `${d.code} ${d.entity} ${d.message}`).join('\n');
  assert.match(msgs, /INVALID_QUEUE_ENVELOPE queue:cteo\/pending\/2026-12-02-01-bad\.md to "cto" does not match target queue folder "cteo"/);
  assert.match(msgs, /INVALID_QUEUE_ENVELOPE queue:cteo\/pending\/2026-12-02-01-bad\.md missing required field "thread_id"/);
  assert.match(msgs, /agent "product" is not allowed to message "cteo"/);
  assert.match(msgs, /audience must be one of/);
  assert.match(msgs, /QUEUE_CONCURRENCY_VIOLATION queue:cteo/);
  assert.match(msgs, /INVALID_TARGET_QUEUE queue:ghost/);
  assert.match(msgs, /CIRCUIT_BREAKER_PENDING/);
  assert.ok(m.meta.stats.errors > 0);
});

test('invalid aquila-flow.md configuration is reported', () => {
  const dir = tmpCopy(MID, { withFlow: true });
  write(
    dir,
    'agentic-development/aquila-flow.md',
    '---\npreset: "weird"\nagents:\n  - id: human\n    skill: x\n    layer: nowhere\n    trigger: sometimes\n    can_message: [ghost]\n---\n# Flow\n',
  );
  const m = scanRepository(dir);
  const flowErrors = m.diagnostics.filter((d) => d.code === 'INVALID_FLOW_CONFIG').map((d) => d.message).join('\n');
  assert.match(flowErrors, /preset must be one of/);
  assert.match(flowErrors, /reserved shared HITL inbox/);
  assert.match(flowErrors, /layer "nowhere"/);
  assert.match(flowErrors, /trigger must be one of/);
  assert.match(flowErrors, /can_message target "ghost"/);
});

test('persona contract linting', () => {
  const dir = tmpCopy(MID);
  write(
    dir,
    'aquila-personas/rogue.md',
    '---\npersona: rogue-agent\ntitle: "Rogue"\nactor: pirate\nsummary: "Uses order_checkout internals."\nfocus_use_cases: [no-such-use-case]\n---\n# Persona\n\n## Profile & Goals\nReads the cart_sessions table.\n',
  );
  const m = scanRepository(dir);
  const c = codes(m);
  for (const code of ['PERSONA_SLUG_MISMATCH', 'UNKNOWN_PERSONA_ACTOR', 'UNKNOWN_PERSONA_USE_CASE', 'MISSING_HEADING', 'PERSONA_LEAKS_TECHNICAL_NAME']) {
    assert.ok(c.includes(code), `expected ${code} in ${c.join(', ')}`);
  }
  const leak = m.diagnostics.find((d) => d.code === 'PERSONA_LEAKS_TECHNICAL_NAME');
  assert.match(leak.message, /order_checkout/);
  assert.match(leak.message, /cart_sessions/);
});

test('personas default to actor coverage, then to all use cases', () => {
  const dir = tmpCopy(MID);
  fs.rmSync(path.join(dir, 'aquila-personas'), { recursive: true, force: true });
  write(
    dir,
    'aquila-personas/generalist.md',
    '---\npersona: generalist\ntitle: "Generalist"\nsummary: "Covers everything."\n---\n# P\n\n## Profile & Goals\nA.\n\n## Verification Heuristics & Edge Cases\nB.\n',
  );
  const m = scanRepository(dir);
  assert.deepEqual(m.diagnostics, []);
  assert.equal(m.personas[0].coverage, 'all');
  assert.equal(m.personas[0].resolvedUseCases.length, m.meta.stats.useCases);
});
