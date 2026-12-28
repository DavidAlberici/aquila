// Aquila 0.7 protocol tooling tests: aquila-read (read-context.mjs, layer-guard.mjs) and
// aquila-flow (aquila-step.mjs). Zero dependencies; builds throwaway git fixtures in os.tmpdir().
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const SKILLS = path.join(REPO, 'protocol', 'skills');
const READ = path.join(SKILLS, 'aquila-read', 'scripts', 'read-context.mjs');
const GUARD = path.join(SKILLS, 'aquila-read', 'scripts', 'layer-guard.mjs');
const STEP = path.join(SKILLS, 'aquila-flow', 'scripts', 'aquila-step.mjs');
const MID = path.join(REPO, 'showcases', 'mid-size-commerce');
const Q = 'agentic-development/queues';

const node = (script, args, opts = {}) =>
  spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
const write = (root, rel, content) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
};
const envelope = (fm, body = '# Msg\n\n## Message\nHello\n\n## Resolution\n') =>
  `---\n${Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}`;
const msg = (id, extra = {}) => ({
  id,
  from: 'product',
  to: 'cto',
  type: 'proposal',
  thread_id: '2026-12-28-thread',
  turn: 1,
  max_turns: 3,
  created_at: '2026-12-28T10:00:00Z',
  ...extra,
});
const wo = (id, extra = {}) =>
  msg(id, { from: 'cto', to: 'cteo', type: 'work-order', target_slices: ['cart_sessions'], target_libraries: [], depends_on: [], resume_branch: 'none', ...extra });

/** Core fixture: mid-size showcase contracts + internal code, barrels, local profile, git on `dev`. */
function makeFixture({ flow = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aq-tool-'));
  fs.cpSync(MID, dir, {
    recursive: true,
    filter: (s) => !s.includes(`${path.sep}agentic-development`) && !s.endsWith('aquila-map.html'),
  });
  write(dir, 'aquila-slices/order_checkout/index.ts', 'export { submitAtomicOrder } from "./src/submit";\n');
  write(dir, 'aquila-slices/order_checkout/src/submit.ts', '// INTERNAL_ORDER_CHECKOUT_CODE\n');
  write(dir, 'aquila-slices/cart_sessions/index.ts', 'export { getCart } from "./src/cart";\n');
  write(dir, 'aquila-slices/cart_sessions/src/cart.ts', '// INTERNAL_CART_CODE\n');
  write(dir, 'aquila-libraries/money_math/index.ts', 'export { roundMinor } from "./src/round";\n');
  write(dir, 'aquila-libraries/money_math/src/round.ts', '// INTERNAL_MONEY_CODE\n');
  write(dir, '.gitignore', 'aquila-user.local.md\n');
  write(dir, 'aquila-user.local.md', '---\nname: "Test Founder"\nprofile: "business"\ndefault_skill: "aquila-product"\ndetail_level: "concise"\n---\nLOCAL_PROFILE_SECRET\n');
  if (flow) {
    const preset = fs.readFileSync(path.join(REPO, 'protocol', 'presets', 'solo-business', 'aquila-flow.md'), 'utf8');
    write(dir, 'agentic-development/aquila-flow.md', preset);
    for (const a of ['product', 'cto', 'cteo', 'persona-qa']) for (const s of ['pending', 'in-progress', 'done']) write(dir, `${Q}/${a}/${s}/.gitkeep`, '');
    for (const s of ['pending', 'done']) write(dir, `${Q}/human/${s}/.gitkeep`, '');
  }
  git(dir, 'init', '-q', '-b', 'dev');
  git(dir, 'config', 'core.autocrlf', 'false');
  git(dir, 'config', 'user.email', 'aquila@test.local');
  git(dir, 'config', 'user.name', 'Aquila Test');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'fixture');
  return dir;
}

const commitAll = (dir, m = 'seed') => {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', m);
};
const files = (out) => (out.match(/^# FILE: .+$/gm) || []).map((l) => l.slice(8));

// ---------------------------------------------------------------------------
// read-context.mjs
// ---------------------------------------------------------------------------

test('read-context: every canonical layer is deterministic and blindfolded', () => {
  const dir = makeFixture();
  const run = (...a) => {
    const r = node(READ, ['--repo', dir, ...a]);
    assert.equal(r.status, 0, r.stderr);
    const again = node(READ, ['--repo', dir, ...a]);
    assert.equal(again.stdout, r.stdout, `non-deterministic output for ${a.join(' ')}`);
    assert.ok(!r.stdout.includes('LOCAL_PROFILE_SECRET'), 'headless output must never include aquila-user.local.md');
    return r.stdout;
  };

  const product = run('--layer', 'product');
  assert.deepEqual(files(product), ['aquila-purposes.md']);
  assert.match(product, /^layer: product$/m);

  const personas = run('--layer', 'personas');
  assert.deepEqual(files(personas), [
    'aquila-purposes.md',
    'aquila-personas/finance-auditor.md',
    'aquila-personas/guest-shopper.md',
    'aquila-personas/store-merch-admin.md',
  ]);

  const arch = run('--layer', 'architecture');
  const archFiles = files(arch);
  assert.ok(archFiles.includes('aquila-slices/order_checkout/capabilities/submit_atomic_order.md'));
  assert.ok(archFiles.every((f) => f.endsWith('.md')), 'architecture emits contracts only');
  assert.ok(!archFiles.some((f) => f.startsWith('aquila-personas/')));
  assert.ok(!arch.includes('INTERNAL_'));
  assert.equal(run().replace(/^layer: .*$/m, ''), arch.replace(/^layer: .*$/m, ''), 'default layer == architecture');

  const barrels = run('--layer', 'architecture', '--with-barrels');
  assert.ok(files(barrels).includes('aquila-slices/order_checkout/index.ts'));
  assert.ok(!barrels.includes('INTERNAL_'));

  const uc = run('--layer', 'architecture', '--use-cases', 'complete-verified-checkout');
  assert.match(uc, /^mode: drill-down$/m);
  assert.ok(files(uc).every((f) => f.includes('/capabilities/')));

  const box = run('--layer', 'box:order_checkout');
  const boxFiles = files(box);
  assert.equal(boxFiles[0], 'aquila-rules.md');
  assert.ok(boxFiles.includes('aquila-slices/order_checkout/src/submit.ts'), 'box layer sees its own internals');
  assert.ok(boxFiles.includes('aquila-slices/cart_sessions/index.ts'), 'box layer sees dependency barrels');
  assert.ok(boxFiles.includes('aquila-libraries/money_math/index.ts'));
  assert.ok(box.includes('INTERNAL_ORDER_CHECKOUT_CODE'));
  assert.ok(!box.includes('INTERNAL_CART_CODE') && !box.includes('INTERNAL_MONEY_CODE'), 'never other boxes internals');
  assert.ok(!boxFiles.some((f) => f.startsWith('aquila-slices/') && !f.startsWith('aquila-slices/order_checkout/') && !f.endsWith('/index.ts')));
});

test('read-context: --interactive alone surfaces aquila-user.local.md', () => {
  const dir = makeFixture();
  const r = node(READ, ['--repo', dir, '--layer', 'product', '--interactive']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^interactive: true$/m);
  assert.match(r.stdout, /^local_profile: present$/m);
  assert.ok(r.stdout.includes('LOCAL_PROFILE_SECRET'));
  fs.rmSync(path.join(dir, 'aquila-user.local.md'));
  const absent = node(READ, ['--repo', dir, '--interactive']);
  assert.match(absent.stdout, /^local_profile: absent$/m);
});

test('read-context: negative cases exit 1 with clear errors', () => {
  const dir = makeFixture();
  const cases = [
    [['--layer', 'product', '--slices', 'cart_sessions'], /only apply to --layer architecture/],
    [['--layer', 'box:order_checkout', '--use-cases', 'x'], /only apply to --layer architecture/],
    [['--layer', 'personas', '--with-barrels'], /--with-barrels only applies/],
    [['--layer', 'galaxy'], /Unknown layer "galaxy"/],
    [['--layer', 'box:'], /requires at least one box name/],
    [['--layer', 'box:Bad-Name'], /Invalid box name/],
    [['--layer', 'box:not_a_box'], /Box "not_a_box" not found/],
    [['--bogus'], /Unknown or incomplete argument/],
  ];
  for (const [args, re] of cases) {
    const r = node(READ, ['--repo', dir, ...args]);
    assert.equal(r.status, 1, `expected exit 1 for ${args.join(' ')}`);
    assert.match(r.stderr, re);
  }
  assert.equal(node(READ, ['--repo', path.join(dir, 'nope')]).status, 1);
});

// ---------------------------------------------------------------------------
// layer-guard.mjs --verify-git
// ---------------------------------------------------------------------------

function verify(dir, ...args) {
  const r = node(GUARD, ['--verify-git', '--repo', dir, '--json', ...args]);
  const parsed = JSON.parse(r.stdout || '{}');
  return { status: r.status, ...parsed };
}

test('layer-guard --verify-git: allowed and forbidden writes for every layer', () => {
  const dir = makeFixture();
  const reset = () => {
    git(dir, 'reset', '-q', '--hard');
    git(dir, 'clean', '-qfd');
  };
  const scenario = (layerArgs, mutate, expectOk, expectViolations = []) => {
    reset();
    mutate();
    const res = verify(dir, ...layerArgs);
    assert.equal(res.ok, expectOk, `${layerArgs.join(' ')}: ${JSON.stringify(res.violations)}`);
    assert.equal(res.status, expectOk ? 0 : 1);
    for (const v of expectViolations) assert.ok(res.violations.some((x) => x.path === v), `expected violation ${v}`);
  };
  const touch = (rel, c = 'x\n') => () => write(dir, rel, c);
  const both = (...fns) => () => fns.forEach((f) => f());

  // clean tree
  scenario(['--layer', 'architecture'], () => {}, true);
  // product: read-only unless --allow-purpose-writes; queue drop to cto allowed via --can-message
  scenario(['--layer', 'product'], touch('aquila-purposes.md', 'edited\n'), false, ['aquila-purposes.md']);
  scenario(['--layer', 'product', '--allow-purpose-writes'], touch('aquila-purposes.md', 'edited\n'), true);
  scenario(['--layer', 'product', '--can-message', 'cto'], touch(`${Q}/cto/pending/2026-12-28-01-p.md`), true);
  scenario(['--layer', 'product', '--can-message', 'cto'], touch(`${Q}/cteo/pending/2026-12-28-01-p.md`), false, [`${Q}/cteo/pending/2026-12-28-01-p.md`]);
  // personas
  scenario(['--layer', 'personas'], touch('aquila-personas/new-persona.md'), true);
  scenario(['--layer', 'personas'], touch('aquila-purposes.md', 'x\n'), false, ['aquila-purposes.md']);
  scenario(['--layer', 'personas'], touch('aquila-slices/cart_sessions/src/cart.ts'), false);
  // architecture
  scenario(['--layer', 'architecture', '--can-message', 'cteo,human'], both(touch('aquila-purposes.md', 'x\n'), touch(`${Q}/cteo/pending/2026-12-28-02-wo.md`)), true);
  scenario(['--layer', 'architecture'], touch('aquila-slices/cart_sessions/aquila-slice-cart_sessions.md', 'x\n'), false);
  scenario(['--layer', 'architecture'], touch('aquila-slices/order_checkout/aquila-slice-order_checkout-plan.md'), false, ['aquila-slices/order_checkout/aquila-slice-order_checkout-plan.md']);
  scenario(['--layer', 'architecture'], touch('src/App.tsx', '// glue\n'), false, ['src/App.tsx']);
  // box: own internals + migrations OK; cross-slice internal edit forbidden; host glue only in implementation mode
  scenario(['--layer', 'box:order_checkout'], both(touch('aquila-slices/order_checkout/src/submit.ts'), touch('aquila-slices/order_checkout/aquila-slice-order_checkout-plan.md'), touch('migrations/V2__x.sql')), true);
  scenario(['--layer', 'box:order_checkout'], touch('aquila-slices/cart_sessions/src/cart.ts'), false, ['aquila-slices/cart_sessions/src/cart.ts']);
  scenario(['--layer', 'box:order_checkout'], touch('aquila-libraries/money_math/src/round.ts'), false);
  scenario(['--layer', 'box:order_checkout'], touch('src/App.tsx', '// glue\n'), false, ['src/App.tsx']);
  scenario(['--layer', 'box:order_checkout', '--implementation'], touch('src/App.tsx', '// glue\n'), true);
  scenario(['--layer', 'implementation:order_checkout,cart_sessions'], both(touch('src/App.tsx', '// glue\n'), touch('aquila-slices/cart_sessions/src/cart.ts')), true);
  scenario(['--layer', 'box:order_checkout'], touch('aquila-purposes.md', 'x\n'), false);
  scenario(['--layer', 'box:order_checkout', '--allow-purpose-writes'], touch('aquila-purposes.md', 'x\n'), true);
  scenario(['--layer', 'box:brand_new_slice'], touch('aquila-slices/brand_new_slice/aquila-slice-brand_new_slice-plan.md'), true);
  scenario(['--layer', 'architecture', '--allow', 'docs/**'], touch('docs/adr.md'), true);
  // deletions and renames are verified too
  scenario(['--layer', 'architecture'], () => fs.rmSync(path.join(dir, 'aquila-rules.md')), false, ['aquila-rules.md']);
  // git-ignored local profile never shows up; an un-ignored one is always a violation
  scenario(['--layer', 'architecture'], touch('aquila-user.local.md', 'changed\n'), true);
  scenario(
    ['--layer', 'box:order_checkout', '--implementation'],
    both(() => fs.writeFileSync(path.join(dir, '.gitignore'), ''), touch('aquila-user.local.md', 'changed\n')),
    false,
    ['aquila-user.local.md'],
  );
  // own queue moves via --agent
  reset();
  write(dir, `${Q}/cto/pending/2026-12-28-03-m.md`, envelope(msg('2026-12-28-03-m')));
  commitAll(dir);
  fs.mkdirSync(path.join(dir, `${Q}/cto/in-progress`), { recursive: true });
  git(dir, 'mv', `${Q}/cto/pending/2026-12-28-03-m.md`, `${Q}/cto/in-progress/2026-12-28-03-m.md`);
  assert.equal(verify(dir, '--layer', 'architecture').ok, false);
  assert.equal(verify(dir, '--layer', 'architecture', '--agent', 'cto').ok, true);
  assert.equal(verify(dir, '--layer', 'architecture', '--agent', 'cteo').ok, false);
  git(dir, 'reset', '-q', '--hard', 'HEAD~1');
});

test('layer-guard --verify-git --since catches committed out-of-layer changes', () => {
  const dir = makeFixture();
  git(dir, 'checkout', '-q', '-b', 'feat/x');
  write(dir, 'aquila-slices/order_checkout/src/submit.ts', '// changed\n');
  commitAll(dir, 'in-layer');
  assert.equal(verify(dir, '--layer', 'box:order_checkout', '--since', 'dev').ok, true);
  write(dir, 'aquila-slices/cart_sessions/src/cart.ts', '// sneaky\n');
  commitAll(dir, 'out-of-layer');
  const res = verify(dir, '--layer', 'box:order_checkout', '--since', 'dev');
  assert.equal(res.ok, false);
  assert.deepEqual(res.violations.map((v) => v.path), ['aquila-slices/cart_sessions/src/cart.ts']);
});

test('layer-guard --verify-git: usage errors', () => {
  const dir = makeFixture();
  assert.equal(node(GUARD, ['--verify-git', '--repo', dir]).status, 1);
  assert.match(node(GUARD, ['--verify-git', '--repo', dir, '--layer', 'nope']).stderr, /Unknown layer/);
  assert.match(node(GUARD, ['--verify-git', '--repo', os.tmpdir(), '--layer', 'product']).stderr, /Not a git work tree/);
  assert.equal(node(GUARD, []).status, 1);
});

// ---------------------------------------------------------------------------
// layer-guard.mjs --check-hook-stdin
// ---------------------------------------------------------------------------

function hook(dir, env, payload) {
  return node(GUARD, ['--check-hook-stdin'], {
    input: JSON.stringify(payload),
    env: { ...process.env, AQUILA_REPO: dir, AQUILA_LAYER: '', AQUILA_CAN_MESSAGE: '', AQUILA_INTERACTIVE: '', ...env },
  });
}

test('layer-guard --check-hook-stdin: Claude Code & Gemini CLI payloads per layer', () => {
  const dir = makeFixture();
  const claude = (tool, file) => ({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { file_path: file }, cwd: dir });
  const gemini = (tool, file) => ({ hook_event_name: 'BeforeTool', tool_name: tool, tool_input: { file_path: file } });
  const cases = [
    // [layer env, payload, expected exit]
    [{}, claude('Write', 'aquila-slices/cart_sessions/src/cart.ts'), 0], // no AQUILA_LAYER -> not applicable
    [{ AQUILA_LAYER: 'product' }, claude('Read', 'aquila-purposes.md'), 0],
    [{ AQUILA_LAYER: 'product' }, claude('Read', 'aquila-slices/cart_sessions/aquila-slice-cart_sessions.md'), 2],
    [{ AQUILA_LAYER: 'product' }, claude('Read', 'src/App.tsx'), 2],
    [{ AQUILA_LAYER: 'product' }, claude('Edit', 'aquila-purposes.md'), 2],
    [{ AQUILA_LAYER: 'product', AQUILA_CAN_MESSAGE: 'cto' }, claude('Write', `${Q}/cto/pending/2026-12-28-01-x.md`), 0],
    [{ AQUILA_LAYER: 'product', AQUILA_CAN_MESSAGE: 'cto' }, claude('Write', `${Q}/human/pending/2026-12-28-01-x.md`), 2],
    [{ AQUILA_LAYER: 'personas' }, gemini('read_file', 'aquila-personas/guest-shopper.md'), 0],
    [{ AQUILA_LAYER: 'personas' }, gemini('write_file', 'aquila-personas/new.md'), 0],
    [{ AQUILA_LAYER: 'personas' }, gemini('read_file', 'aquila-libraries/money_math/aquila-library-money_math.md'), 2],
    [{ AQUILA_LAYER: 'architecture' }, gemini('read_file', 'aquila-slices/order_checkout/capabilities/submit_atomic_order.md'), 0],
    [{ AQUILA_LAYER: 'architecture' }, gemini('read_file', 'aquila-slices/order_checkout/index.ts'), 0],
    [{ AQUILA_LAYER: 'architecture' }, gemini('read_file', 'aquila-slices/order_checkout/src/submit.ts'), 2],
    [{ AQUILA_LAYER: 'architecture' }, gemini('replace', 'aquila-purposes.md'), 0],
    [{ AQUILA_LAYER: 'architecture' }, gemini('replace', 'aquila-slices/order_checkout/aquila-slice-order_checkout.md'), 2],
    [{ AQUILA_LAYER: 'architecture' }, { tool_name: 'Grep', tool_input: { path: 'aquila-slices/order_checkout' } }, 2],
    [{ AQUILA_LAYER: 'architecture' }, { tool_name: 'Grep', tool_input: { path: '.' } }, 0],
    [{ AQUILA_LAYER: 'architecture' }, { tool_name: 'Bash', tool_input: { command: 'cat aquila-slices/x/src/y.ts' } }, 0],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Read', 'aquila-slices/order_checkout/src/submit.ts'), 0],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Read', 'aquila-slices/cart_sessions/index.ts'), 0],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Read', 'aquila-slices/cart_sessions/src/cart.ts'), 2],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Edit', 'aquila-slices/cart_sessions/src/cart.ts'), 2],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Edit', 'aquila-slices/order_checkout/src/submit.ts'), 0],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Edit', 'src/App.tsx'), 2],
    [{ AQUILA_LAYER: 'box:order_checkout', AQUILA_IMPLEMENTATION: '1' }, claude('Edit', 'src/App.tsx'), 0],
    [{ AQUILA_LAYER: 'box:order_checkout' }, claude('Edit', path.join(dir, 'aquila-slices', 'order_checkout', 'src', 'submit.ts')), 0],
    [{ AQUILA_LAYER: 'architecture' }, claude('Read', 'aquila-user.local.md'), 2],
    [{ AQUILA_LAYER: 'architecture', AQUILA_INTERACTIVE: '1' }, claude('Read', 'aquila-user.local.md'), 0],
    [{ AQUILA_LAYER: 'architecture', AQUILA_INTERACTIVE: '1' }, claude('Write', 'aquila-user.local.md'), 2],
    [{ AQUILA_LAYER: 'architecture' }, claude('Write', path.join(os.tmpdir(), 'outside-repo.md')), 0],
    [{ AQUILA_LAYER: 'galaxy' }, claude('Read', 'aquila-purposes.md'), 2], // fail closed on misconfiguration
  ];
  for (const [env, payload, expected] of cases) {
    const r = hook(dir, env, payload);
    assert.equal(r.status, expected, `${JSON.stringify(env)} ${JSON.stringify(payload)} -> ${r.status} ${r.stderr}`);
    if (expected === 2) assert.match(r.stderr, /aquila layer-guard/);
  }
  assert.equal(hook(dir, { AQUILA_LAYER: 'product' }, 'not json').status, 0);
});

// ---------------------------------------------------------------------------
// aquila-step.mjs
// ---------------------------------------------------------------------------

const step = (dir, ...args) => node(STEP, [...args, '--repo', dir]);
const ls = (dir, rel) => (fs.existsSync(path.join(dir, rel)) ? fs.readdirSync(path.join(dir, rel)).filter((f) => f.endsWith('.md')) : []);

test('aquila-step: dry-run, prepare, single-worker lock, finalize, and commits', () => {
  const dir = makeFixture({ flow: true });
  write(dir, `${Q}/cto/pending/2026-12-28-01-first.md`, envelope(msg('2026-12-28-01-first')));
  write(dir, `${Q}/cto/pending/2026-12-28-02-second.md`, envelope(msg('2026-12-28-02-second')));
  commitAll(dir);
  const head = git(dir, 'rev-parse', 'HEAD');

  const dry = step(dir, 'cto', '--runner', 'dry-run');
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stderr, /DRY-RUN: would claim .*2026-12-28-01-first\.md/);
  assert.match(dry.stdout, /# Aquila Flow Prompt Bundle/);
  assert.match(dry.stdout, /## 4\. Blindfolded Context \(read-context\.mjs --layer architecture\)/);
  assert.ok(!dry.stdout.includes('LOCAL_PROFILE_SECRET'), 'bundle never includes the local profile');
  assert.ok(!dry.stdout.includes('INTERNAL_'), 'architecture bundle never includes internal code');
  assert.equal(git(dir, 'rev-parse', 'HEAD'), head, 'dry-run commits nothing');
  assert.equal(git(dir, 'status', '--porcelain'), '');

  const prep = step(dir, '--prepare', 'cto');
  assert.equal(prep.status, 0, prep.stderr);
  assert.match(prep.stderr, /CLAIMED 2026-12-28-01-first\.md .*\[committed\]/);
  assert.deepEqual(ls(dir, `${Q}/cto/in-progress`), ['2026-12-28-01-first.md']);
  assert.match(git(dir, 'log', '-1', '--format=%s'), /aquila-step\(cto\): claim 2026-12-28-01-first/);

  const busy = step(dir, '--prepare', 'cto');
  assert.equal(busy.status, 0);
  assert.match(busy.stderr, /BUSY: single-worker lock active/);
  assert.match(step(dir, 'cto', '--runner', 'dry-run').stderr, /BUSY/);

  // The "brain" acts inside its layer: edits purposes + emits a valid work order + records a resolution.
  fs.appendFileSync(path.join(dir, 'aquila-purposes.md'), '\n');
  write(dir, `${Q}/cteo/pending/2026-12-28-03-wo.md`, envelope(wo('2026-12-28-03-wo', { turn: 2 })));
  fs.appendFileSync(path.join(dir, `${Q}/cto/in-progress/2026-12-28-01-first.md`), '- Queued 2026-12-28-03-wo.\n');
  const fin = step(dir, '--finalize', 'cto');
  assert.equal(fin.status, 0, fin.stderr);
  assert.match(fin.stderr, /layer-guard: PASS/);
  assert.match(fin.stderr, /FINALIZED 2026-12-28-01-first\.md -> .*cto\/done/);
  assert.deepEqual(ls(dir, `${Q}/cto/done`), ['2026-12-28-01-first.md']);
  assert.deepEqual(ls(dir, `${Q}/cto/in-progress`), []);
  assert.equal(git(dir, 'status', '--porcelain'), '', 'finalize commits everything it verified');
  assert.match(step(dir, '--finalize', 'cto').stderr, /NOTHING TO FINALIZE/);

  const status = JSON.parse(step(dir, '--status', '--json').stdout);
  assert.equal(status.agents.find((a) => a.id === 'cteo').pending, 1);
  assert.equal(step(dir, '--validate').status, 0);
});

test('aquila-step: finalize rejects out-of-layer writes and invalid outbound envelopes', () => {
  const dir = makeFixture({ flow: true });
  write(dir, `${Q}/cto/pending/2026-12-28-01-a.md`, envelope(msg('2026-12-28-01-a')));
  commitAll(dir);
  assert.equal(step(dir, '--prepare', 'cto').status, 0);
  const head = git(dir, 'rev-parse', 'HEAD');

  write(dir, 'aquila-slices/cart_sessions/src/cart.ts', '// architecture agent touching code\n');
  const bad = step(dir, '--finalize', 'cto');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /VIOLATION\] M aquila-slices\/cart_sessions\/src\/cart\.ts/);
  assert.match(bad.stderr, /FINALIZE REJECTED: layer-guard/);
  assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
  assert.deepEqual(ls(dir, `${Q}/cto/in-progress`), ['2026-12-28-01-a.md']);
  git(dir, 'checkout', '-q', '--', 'aquila-slices/cart_sessions/src/cart.ts');

  write(dir, `${Q}/cteo/pending/2026-12-28-02-wo.md`, envelope(wo('2026-12-28-02-wo', { target_slices: ['Not-Snake'] })));
  const env = step(dir, '--finalize', 'cto');
  assert.equal(env.status, 1);
  assert.match(env.stderr, /invalid outbound envelope/);
  assert.match(env.stderr, /must be a bare snake_case box name/);
  fs.rmSync(path.join(dir, `${Q}/cteo/pending/2026-12-28-02-wo.md`));

  write(dir, `${Q}/persona-qa/pending/2026-12-28-03-x.md`, envelope(msg('2026-12-28-03-x', { from: 'cto', to: 'persona-qa', type: 'question' })));
  const forbidden = step(dir, '--finalize', 'cto');
  assert.equal(forbidden.status, 1, 'cto may not message persona-qa in solo-business');
  fs.rmSync(path.join(dir, `${Q}/persona-qa/pending/2026-12-28-03-x.md`));

  assert.equal(step(dir, '--finalize', 'cto').status, 0);
});

test('aquila-step: turn > max_turns circuit breaker routes to queues/human/pending with zero tokens', () => {
  const dir = makeFixture({ flow: true });
  write(dir, `${Q}/cto/pending/2026-12-28-01-loop.md`, envelope(msg('2026-12-28-01-loop', { from: 'persona-qa', type: 'bug-report', turn: 4, max_turns: 3 })));
  commitAll(dir);
  const dry = step(dir, 'cto', '--runner', 'dry-run');
  assert.match(dry.stderr, /DRY-RUN: would escalate .* \(max-turns-exceeded\)/);
  assert.deepEqual(ls(dir, `${Q}/cto/pending`), ['2026-12-28-01-loop.md']);

  const r = step(dir, '--prepare', 'cto');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /ESCALATED 2026-12-28-01-loop\.md .*reason: max-turns-exceeded; zero LLM tokens/);
  assert.equal(r.stdout, '', 'no prompt bundle is produced for escalations');
  assert.deepEqual(ls(dir, `${Q}/human/pending`), ['2026-12-28-01-loop.md']);
  assert.deepEqual(ls(dir, `${Q}/cto/in-progress`), []);
  const moved = fs.readFileSync(path.join(dir, `${Q}/human/pending/2026-12-28-01-loop.md`), 'utf8');
  for (const line of ['to: "human"', 'type: "hitl-escalation"', 'reason: "max-turns-exceeded"', 'return_to: "cto"', 'audience: "any"']) {
    assert.ok(moved.includes(line), `missing ${line}`);
  }
  assert.match(moved, /## Mailman Escalation/);
  assert.equal(git(dir, 'status', '--porcelain'), '');
  assert.match(git(dir, 'log', '-1', '--format=%s'), /escalate 2026-12-28-01-loop -> human \(max-turns-exceeded\)/);
  assert.equal(step(dir, '--validate').status, 0);
});

test('aquila-step: invalid envelopes/targets and locked boxes are rejected to the human inbox', () => {
  const dir = makeFixture({ flow: true });
  write(dir, `${Q}/cteo/pending/2026-12-28-01-bad.md`, envelope({ id: 'wrong-id', from: 'cto', to: 'cto', type: 'work-order' }));
  write(dir, `${Q}/cteo/pending/2026-12-28-02-badtarget.md`, envelope(wo('2026-12-28-02-badtarget', { from: 'product' })));
  write(dir, `${Q}/cteo/pending/2026-12-28-03-locked.md`, envelope(wo('2026-12-28-03-locked', { target_slices: ['billing_payments'] })));
  write(dir, `${Q}/cteo/pending/2026-12-28-04-signed.md`, envelope(wo('2026-12-28-04-signed', { target_slices: ['billing_payments'], human_signoff: ['billing_payments'] })));
  commitAll(dir);

  const r1 = step(dir, '--prepare', 'cteo');
  assert.match(r1.stderr, /ESCALATED 2026-12-28-01-bad\.md .*needs-clarification/);
  const bad = fs.readFileSync(path.join(dir, `${Q}/human/pending/2026-12-28-01-bad.md`), 'utf8');
  assert.match(bad, /Rejected invalid queue envelope/);
  assert.match(bad, /must match filename/);

  const r2 = step(dir, '--prepare', 'cteo');
  assert.match(r2.stderr, /ESCALATED 2026-12-28-02-badtarget\.md/);
  assert.match(fs.readFileSync(path.join(dir, `${Q}/human/pending/2026-12-28-02-badtarget.md`), 'utf8'), /agent "product" is not allowed to message "cteo"/);

  const r3 = step(dir, '--prepare', 'cteo');
  assert.match(r3.stderr, /ESCALATED 2026-12-28-03-locked\.md .*policy-locked/);

  const r4 = step(dir, '--prepare', 'cteo');
  assert.match(r4.stderr, /CLAIMED 2026-12-28-04-signed\.md/);
  assert.match(r4.stdout, /--layer box:billing_payments\)/);
  assert.match(r4.stdout, /implementation mode/);
});

test('aquila-step: cteo eligibility honours depends_on and live -plan.md locks', () => {
  const dir = makeFixture({ flow: true });
  // shipping_fulfillment holds an active -plan.md lock in the showcase contracts
  write(dir, `${Q}/cteo/pending/2026-12-28-01-locked-by-plan.md`, envelope(wo('2026-12-28-01-locked-by-plan', { target_slices: ['shipping_fulfillment'] })));
  write(dir, `${Q}/cteo/pending/2026-12-28-02-blocked.md`, envelope(wo('2026-12-28-02-blocked', { depends_on: ['2026-12-28-09-missing'] })));
  write(dir, `${Q}/cteo/pending/2026-12-28-03-resume.md`, envelope(wo('2026-12-28-03-resume', { target_slices: ['shipping_fulfillment'], resume_branch: 'feat/aquila-x' })));
  commitAll(dir);
  const r = step(dir, '--prepare', 'cteo');
  assert.match(r.stderr, /SKIP 2026-12-28-01-locked-by-plan\.md: active -plan\.md lock on: shipping_fulfillment/);
  assert.match(r.stderr, /SKIP 2026-12-28-02-blocked\.md: depends_on not yet done/);
  assert.match(r.stderr, /CLAIMED 2026-12-28-03-resume\.md/);
});

test('aquila-step: agent-driven escalation of the claimed item and runner failure', () => {
  const dir = makeFixture({ flow: true });
  write(dir, `${Q}/cto/pending/2026-12-28-01-ambiguous.md`, envelope(msg('2026-12-28-01-ambiguous')));
  commitAll(dir);
  assert.equal(step(dir, '--prepare', 'cto').status, 0);
  const claimed = path.join(dir, `${Q}/cto/in-progress/2026-12-28-01-ambiguous.md`);
  let t = fs.readFileSync(claimed, 'utf8');
  t = t.replace('to: "cto"', 'to: "human"').replace('type: "proposal"', 'type: "hitl-escalation"\naudience: "product"\nreason: "needs-clarification"\nreturn_to: "cto"');
  fs.writeFileSync(claimed, t);
  const fin = step(dir, '--finalize', 'cto');
  assert.equal(fin.status, 0, fin.stderr);
  assert.match(fin.stderr, /FINALIZED 2026-12-28-01-ambiguous\.md -> .*human\/pending/);
  assert.deepEqual(ls(dir, `${Q}/human/pending`), ['2026-12-28-01-ambiguous.md']);

  // a failing runner CLI escalates the claim to the human inbox (audience: tech)
  write(dir, `${Q}/cto/pending/2026-12-28-02-runner.md`, envelope(msg('2026-12-28-02-runner')));
  write(dir, 'agentic-development/aquila-flow.md', fs.readFileSync(path.join(dir, 'agentic-development/aquila-flow.md'), 'utf8').replace('branch: "dev"', `branch: "dev"\nrunners:\n  claude: "${process.execPath.replace(/\\/g, '/')} -e process.exit(3)"`));
  commitAll(dir);
  const run = step(dir, 'cto', '--runner', 'claude');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /RUNNER FAILED -> escalated/);
  assert.match(fs.readFileSync(path.join(dir, `${Q}/human/pending/2026-12-28-02-runner.md`), 'utf8'), /audience: "tech"/);
});

test('aquila-step: runner success path pipes the bundle and finalizes', () => {
  const dir = makeFixture({ flow: true });
  write(dir, `${Q}/cto/pending/2026-12-28-01-ok.md`, envelope(msg('2026-12-28-01-ok')));
  const fake = path.join(dir, 'fake-runner.mjs').replace(/\\/g, '/');
  fs.writeFileSync(
    fake,
    `import fs from 'node:fs';\nconst bundle = fs.readFileSync(0, 'utf8');\nif (!bundle.includes('Aquila Flow Prompt Bundle') || process.env.AQUILA_LAYER !== 'architecture' || process.env.AQUILA_AGENT !== 'cto') process.exit(9);\nfs.appendFileSync(process.env.AQUILA_REPO + '/aquila-purposes.md', '\\n');\n`,
  );
  write(dir, '.gitignore', 'aquila-user.local.md\nfake-runner.mjs\n');
  write(dir, 'agentic-development/aquila-flow.md', fs.readFileSync(path.join(dir, 'agentic-development/aquila-flow.md'), 'utf8').replace('branch: "dev"', `branch: "dev"\nrunners:\n  codex: "${process.execPath.replace(/\\/g, '/')} ${fake}"`));
  commitAll(dir);
  const r = step(dir, 'cto', '--runner', 'codex');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /FINALIZED 2026-12-28-01-ok\.md/);
  assert.equal(git(dir, 'status', '--porcelain'), '');
});

test('aquila-step: configuration and argument errors', () => {
  const core = makeFixture();
  assert.match(step(core, '--status').stderr, /Core-Only repository/);
  const dir = makeFixture({ flow: true });
  assert.match(step(dir, 'ghost', '--runner', 'dry-run').stderr, /Unknown agent "ghost"/);
  assert.match(step(dir, '--prepare', 'human').stderr, /shared HITL inbox/);
  assert.match(step(dir, 'cto', '--runner', 'skynet').stderr, /Invalid --runner/);
  git(dir, 'checkout', '-q', '-b', 'main-ish');
  assert.match(step(dir, '--prepare', 'cto').stderr, /must happen on "dev"/);
  assert.equal(step(dir, '--status').status, 0, 'read-only modes do not require the flow branch');
  write(dir, 'agentic-development/aquila-flow.md', '---\npreset: "solo-tech"\nagents:\n  - id: cteo\n    skill: aquila-cteo\n    layer: implementation\n    uses_worktree: true\n    can_message: [ghost]\n---\n');
  const invalid = step(dir, '--status');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /worktree is required/);
  assert.match(invalid.stderr, /can_message target "ghost"/);
});

test('tooling scripts are zero-dependency Node ESM', () => {
  const scripts = [
    path.join(SKILLS, 'aquila-read', 'scripts'),
    path.join(SKILLS, 'aquila-flow', 'scripts'),
    path.join(REPO, 'packages', 'aquila-command-center', 'scanner'),
  ].flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.mjs')).map((f) => path.join(d, f)));
  for (const file of scripts) {
    const src = fs.readFileSync(file, 'utf8');
    const specifiers = [...src.matchAll(/^\s*import\s+(?:[^'"]+from\s+)?['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    for (const s of specifiers) {
      assert.ok(s.startsWith('node:') || s.startsWith('./') || s.startsWith('../'), `${path.basename(file)} imports third-party "${s}"`);
    }
    assert.equal(node(file, ['--help']).error, undefined);
  }
});
