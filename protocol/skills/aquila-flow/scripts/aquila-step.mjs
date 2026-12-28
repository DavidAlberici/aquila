#!/usr/bin/env node
/**
 * Aquila Flow Mailman (`0.7.20261228`) — `aquila-step.mjs`
 *
 * Zero-dependency, deterministic queue plumbing for the optional Aquila Flow
 * Way of Working, configured by `agentic-development/aquila-flow.md`. "The
 * Mailman" owns every queue move, lock, circuit breaker, and commit so the
 * "Brain" skills (aquila-product / aquila-cto / aquila-cteo / aquila-persona /
 * custom agents) never manage plumbing or spend tokens on routing.
 *
 * Usage:
 *   node aquila-step.mjs <agent-id> [--runner opencode|claude|codex|gemini|dry-run] [--repo <path>]
 *   node aquila-step.mjs --prepare  <agent-id> [--repo <path>] [--json]
 *   node aquila-step.mjs --finalize <agent-id> [--repo <path>] [--skip-lint]
 *   node aquila-step.mjs --status   [--repo <path>] [--json]
 *   node aquila-step.mjs --validate [--repo <path>]
 *
 * Flow invariants enforced here:
 *   1. concurrency: 1 per agent queue (`queues/<agent>/in-progress/` lock).
 *   2. Only `uses_worktree` agents (cteo) execute code inside `<repo-cteo>`.
 *   3. Only cteo creates/promotes `*-plan.md`; Mailman skips items whose targets hold a live lock.
 *   4. Upstream agents never edit aquila-purposes.md / slice contracts (layer-guard verified).
 *   5. Mandatory circuit breaker: `turn > max_turns` or untouchable `policy.preset: locked`
 *      boxes route straight to `queues/human/pending/` with zero LLM tokens spent.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '../../aquila-read/scripts/yaml-lite.mjs';
import {
  AGENT_ID_RE,
  AQUILA_VERSION,
  BOX_NAME_RE,
  parseLayer,
  resolveBox,
} from '../../aquila-read/scripts/layers-spec.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILLS_ROOT = path.resolve(__dirname, '..', '..');
const READ_CONTEXT = path.join(SKILLS_ROOT, 'aquila-read', 'scripts', 'read-context.mjs');
const LAYER_GUARD = path.join(SKILLS_ROOT, 'aquila-read', 'scripts', 'layer-guard.mjs');

export const FLOW_FILE = 'agentic-development/aquila-flow.md';
export const QUEUES_DIR = 'agentic-development/queues';
export const HUMAN = 'human';
export const AGENT_STATES = ['pending', 'in-progress', 'done'];
export const HUMAN_STATES = ['pending', 'done'];
export const MESSAGE_TYPES = ['proposal', 'bug-report', 'question', 'work-order', 'hitl-escalation'];
export const AUDIENCES = ['product', 'tech', 'any'];
export const HITL_REASONS = [
  'max-turns-exceeded',
  'policy-locked',
  'policy-migration-gated',
  'policy-plan-gated',
  'destructive-db-change',
  'needs-clarification',
];
export const PRESETS = ['solo-tech', 'solo-business', 'enterprise', 'custom'];
export const TRIGGERS = ['interactive', 'cron', 'interactive-or-cron', 'manual'];
export const RUNNERS = ['opencode', 'claude', 'codex', 'gemini', 'dry-run'];
const DEFAULT_RUNNER_COMMANDS = {
  claude: 'claude -p --permission-mode acceptEdits',
  gemini: 'gemini --approval-mode auto_edit',
  codex: 'codex exec --full-auto -',
  opencode: 'opencode run "Read and follow the Aquila Flow prompt bundle at {bundle}"',
};
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/;
const ID_RE = /^\d{4}-\d{2}-\d{2}-\d{2}-[a-z0-9][a-z0-9-]*$/;

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function printUsage() {
  console.log(`Aquila Flow Mailman (${AQUILA_VERSION})

Usage:
  node aquila-step.mjs <agent-id> [--runner opencode|claude|codex|gemini|dry-run] [--repo <path>]
  node aquila-step.mjs --prepare  <agent-id> [--repo <path>] [--json]
  node aquila-step.mjs --finalize <agent-id> [--repo <path>] [--skip-lint]
  node aquila-step.mjs --status   [--repo <path>] [--json]
  node aquila-step.mjs --validate [--repo <path>]

Options:
  --runner <name>   Full tick: claim -> invoke runner CLI -> finalize (default: dry-run, read-only)
  --prepare         Claim the oldest eligible item (commit) and print the prompt bundle (for in-IDE schedulers)
  --finalize        Verify layer-guard + envelopes + lint, move in-progress -> done, and commit
  --no-commit       Perform file moves without git commits
  --skip-lint       Skip the configured lint_command during --finalize
  --json            Machine-readable output (--prepare / --status)`);
}

function parseArgs(argv) {
  const opts = { mode: 'tick', agent: null, runner: null, repo: null, json: false, noCommit: false, skipLint: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--prepare') opts.mode = 'prepare';
    else if (a === '--finalize') opts.mode = 'finalize';
    else if (a === '--status') opts.mode = 'status';
    else if (a === '--validate') opts.mode = 'validate';
    else if (a === '--json') opts.json = true;
    else if (a === '--no-commit') opts.noCommit = true;
    else if (a === '--skip-lint') opts.skipLint = true;
    else if (a === '--repo' && argv[i + 1]) opts.repo = argv[++i];
    else if (a.startsWith('--repo=')) opts.repo = a.slice(7);
    else if (a === '--runner' && argv[i + 1]) opts.runner = argv[++i];
    else if (a.startsWith('--runner=')) opts.runner = a.slice(9);
    else if (!a.startsWith('-') && !opts.agent) opts.agent = a;
    else throw new Error(`Unknown or incomplete argument: ${a}`);
  }
  if (opts.runner && !RUNNERS.includes(opts.runner)) {
    throw new Error(`Invalid --runner "${opts.runner}" (expected one of: ${RUNNERS.join(', ')}).`);
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Filesystem & git helpers
// ---------------------------------------------------------------------------

const posix = (p) => String(p).replace(/\\/g, '/');

function listMessages(absDir) {
  if (!fs.existsSync(absDir)) return [];
  return fs
    .readdirSync(absDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.md') && d.name.toLowerCase() !== 'readme.md')
    .map((d) => d.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function isGitRepo(repoRoot) {
  try {
    execFileSync('git', ['-C', repoRoot, 'rev-parse', '--is-inside-work-tree'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function git(repoRoot, args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    if (allowFail) return null;
    const stderr = err && err.stderr ? String(err.stderr).trim() : String(err);
    throw new Error(`git ${args.join(' ')} failed: ${stderr}`);
  }
}

function isTracked(ctx, rel) {
  if (!ctx.git) return false;
  return git(ctx.repoRoot, ['ls-files', '--error-unmatch', '--', rel], { allowFail: true }) !== null;
}

function moveFile(ctx, fromRel, toRel) {
  const fromAbs = path.join(ctx.repoRoot, fromRel);
  const toAbs = path.join(ctx.repoRoot, toRel);
  if (fs.existsSync(toAbs)) throw new Error(`Refusing to overwrite existing queue item ${toRel}`);
  fs.mkdirSync(path.dirname(toAbs), { recursive: true });
  if (isTracked(ctx, fromRel)) git(ctx.repoRoot, ['mv', '--', fromRel, toRel]);
  else fs.renameSync(fromAbs, toAbs);
}

function commitPaths(ctx, paths, message) {
  if (!ctx.git || ctx.noCommit) return false;
  const unique = Array.from(new Set(paths.map(posix))).filter(
    (p) =>
      fs.existsSync(path.join(ctx.repoRoot, p)) ||
      isTracked(ctx, p) ||
      Boolean((git(ctx.repoRoot, ['ls-tree', '--name-only', 'HEAD', '--', p], { allowFail: true }) || '').trim()),
  );
  if (unique.length === 0) return false;
  const addable = unique.filter((p) => fs.existsSync(path.join(ctx.repoRoot, p)) || isTracked(ctx, p));
  if (addable.length > 0) git(ctx.repoRoot, ['add', '-A', '--', ...addable]);
  const staged = git(ctx.repoRoot, ['diff', '--cached', '--name-only', 'HEAD', '--', ...unique], { allowFail: true });
  if (staged !== null && !staged.trim()) return false;
  git(ctx.repoRoot, ['commit', '-q', '-m', message, '--', ...unique]);
  return true;
}

function changedPaths(ctx) {
  if (!ctx.git) return [];
  const raw = git(ctx.repoRoot, ['status', '--porcelain=v1', '-z', '--untracked-files=all']);
  const out = [];
  const toks = raw.split('\0');
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!t || t.length < 4) continue;
    const xy = t.slice(0, 2);
    out.push({ path: posix(t.slice(3)), status: xy });
    if (xy.includes('R') || xy.includes('C')) {
      const orig = toks[++i];
      if (orig) out.push({ path: posix(orig), status: 'D' });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Flow config & envelope validation
// ---------------------------------------------------------------------------

function asList(val) {
  if (!Array.isArray(val)) return [];
  return val.map((v) => (v === null || v === undefined ? '' : String(v).trim())).filter(Boolean);
}

export function validateFlowConfig(fm) {
  const errors = [];
  const preset = fm.preset ? String(fm.preset) : null;
  if (!preset || !PRESETS.includes(preset)) {
    errors.push(`preset must be one of ${PRESETS.join(' | ')} (got ${JSON.stringify(fm.preset ?? null)}).`);
  }
  const agentsRaw = Array.isArray(fm.agents) ? fm.agents : [];
  if (agentsRaw.length === 0) errors.push('agents must declare at least one agent.');
  const agents = [];
  const ids = new Set();
  for (const [idx, a] of agentsRaw.entries()) {
    if (!a || typeof a !== 'object') {
      errors.push(`agents[${idx}] must be a mapping.`);
      continue;
    }
    const id = a.id ? String(a.id).trim() : '';
    const where = `agent "${id || `#${idx}`}"`;
    if (!AGENT_ID_RE.test(id)) errors.push(`${where}: id must be kebab-case.`);
    if (id === HUMAN) errors.push(`${where}: "human" is the reserved shared HITL inbox, not an agent.`);
    if (ids.has(id)) errors.push(`${where}: duplicate id.`);
    ids.add(id);
    const skill = a.skill ? String(a.skill).trim() : '';
    if (!skill) errors.push(`${where}: skill is required.`);
    const layer = a.layer ? String(a.layer).trim() : '';
    if (!layer) errors.push(`${where}: layer is required.`);
    else if (layer !== 'implementation' && layer !== 'box') {
      try {
        parseLayer(layer);
      } catch (err) {
        errors.push(`${where}: ${err.message}`);
      }
    }
    const trigger = a.trigger ? String(a.trigger).trim() : 'manual';
    if (!TRIGGERS.includes(trigger)) errors.push(`${where}: trigger must be one of ${TRIGGERS.join(' | ')}.`);
    agents.push({
      id,
      skill,
      layer,
      trigger,
      canMessage: asList(a.can_message),
      usesWorktree: a.uses_worktree === true,
      allowPurposeWrites: a.allow_purpose_writes === true,
      poll: a.poll === true,
      description: a.description ? String(a.description) : '',
    });
  }
  for (const a of agents) {
    for (const t of a.canMessage) {
      if (t !== HUMAN && !ids.has(t)) errors.push(`agent "${a.id}": can_message target "${t}" is not a declared agent or "human".`);
      if (t === a.id) errors.push(`agent "${a.id}": cannot message its own queue.`);
    }
  }
  const worktreeAgents = agents.filter((a) => a.usesWorktree);
  if (worktreeAgents.length > 1) errors.push('Only one agent may set uses_worktree: true (single-threaded executor invariant).');
  if (worktreeAgents.length > 0 && !fm.worktree) errors.push('worktree is required when an agent sets uses_worktree: true.');
  return {
    errors,
    config: {
      preset,
      worktree: fm.worktree ? String(fm.worktree) : null,
      branch: fm.branch ? String(fm.branch) : null,
      lintCommand: fm.lint_command ? String(fm.lint_command) : null,
      runners: fm.runners && typeof fm.runners === 'object' ? fm.runners : {},
      agents,
    },
  };
}

export function validateEnvelope(fm, { fileName, queueName, agents }) {
  const errors = [];
  const roster = new Map(agents.map((a) => [a.id, a]));
  const str = (k) => (fm[k] === undefined || fm[k] === null ? '' : String(fm[k]).trim());
  for (const k of ['id', 'from', 'to', 'type', 'thread_id', 'created_at']) {
    if (!str(k)) errors.push(`missing required field "${k}"`);
  }
  const expectedId = fileName.replace(/\.md$/i, '');
  if (str('id') && str('id') !== expectedId) errors.push(`id "${str('id')}" must match filename "${expectedId}"`);
  if (str('id') && !ID_RE.test(str('id'))) errors.push(`id "${str('id')}" must follow YYYY-MM-DD-NN-slug`);
  for (const k of ['turn', 'max_turns']) {
    if (!Number.isInteger(fm[k]) || fm[k] < 1) errors.push(`"${k}" must be an integer >= 1`);
  }
  const to = str('to');
  const from = str('from');
  const type = str('type');
  if (to && to !== queueName) errors.push(`to "${to}" does not match target queue folder "${queueName}"`);
  if (to && to !== HUMAN && !roster.has(to)) errors.push(`to "${to}" is not a declared agent or "human"`);
  if (from && from !== HUMAN && !roster.has(from)) errors.push(`from "${from}" is not a declared agent or "human"`);
  if (from && roster.has(from) && to && to !== HUMAN && !roster.get(from).canMessage.includes(to)) {
    errors.push(`agent "${from}" is not allowed to message "${to}" (can_message: [${roster.get(from).canMessage.join(', ')}])`);
  }
  if (type && !MESSAGE_TYPES.includes(type)) errors.push(`type "${type}" must be one of ${MESSAGE_TYPES.join(' | ')}`);
  if (str('created_at') && !ISO_RE.test(str('created_at'))) errors.push('created_at must be an ISO-8601 timestamp');
  for (const k of ['related_purposes', 'related_use_cases']) {
    if (fm[k] !== undefined && fm[k] !== null && !Array.isArray(fm[k])) errors.push(`"${k}" must be a list`);
  }
  const toAgent = roster.get(to);
  const isExecutorQueue = to === 'cteo' || (toAgent && toAgent.usesWorktree);
  if (type === 'work-order' && to && !isExecutorQueue) errors.push('type "work-order" may only target the executor queue (cteo)');
  if (isExecutorQueue && to) {
    if (type && type !== 'work-order') errors.push(`messages to "${to}" must be type "work-order"`);
    for (const k of ['target_slices', 'target_libraries', 'depends_on']) {
      if (!Array.isArray(fm[k])) errors.push(`work orders require "${k}" (list)`);
    }
    for (const n of [...asList(fm.target_slices), ...asList(fm.target_libraries)]) {
      if (!BOX_NAME_RE.test(n)) errors.push(`target "${n}" must be a bare snake_case box name`);
    }
    if (!str('resume_branch')) errors.push('work orders require "resume_branch" ("none" or a feature branch)');
  }
  if (to === HUMAN) {
    if (type && type !== 'hitl-escalation') errors.push('messages to "human" must be type "hitl-escalation"');
    if (!AUDIENCES.includes(str('audience'))) errors.push(`audience must be one of ${AUDIENCES.join(' | ')}`);
    if (!HITL_REASONS.includes(str('reason'))) errors.push(`reason must be one of ${HITL_REASONS.join(' | ')}`);
    if (!str('return_to') || (str('return_to') !== HUMAN && !roster.has(str('return_to')))) {
      errors.push('return_to must name a declared agent queue');
    }
  }
  return errors;
}

function loadFlow(repoRoot) {
  const abs = path.join(repoRoot, FLOW_FILE);
  if (!fs.existsSync(abs)) {
    throw new Error(
      `No ${FLOW_FILE} found in ${repoRoot}. This looks like a Core-Only repository (Aquila Flow is optional; copy a preset from protocol/presets/ to enable it).`,
    );
  }
  const { frontmatter, hasFrontmatter } = parseFrontmatter(fs.readFileSync(abs, 'utf8'));
  if (!hasFrontmatter) throw new Error(`${FLOW_FILE} must start with YAML frontmatter.`);
  const { errors, config } = validateFlowConfig(frontmatter);
  if (errors.length > 0) throw new Error(`Invalid ${FLOW_FILE}:\n  - ${errors.join('\n  - ')}`);
  return config;
}

function queueAbs(ctx, queue, state) {
  return path.join(ctx.repoRoot, QUEUES_DIR, queue, state);
}

function queueRel(queue, state, file) {
  return `${QUEUES_DIR}/${queue}/${state}/${file}`;
}

function readMessage(ctx, rel) {
  const raw = fs.readFileSync(path.join(ctx.repoRoot, rel), 'utf8');
  return { rel, raw, ...parseFrontmatter(raw) };
}

// ---------------------------------------------------------------------------
// Frontmatter rewriting (comment-preserving)
// ---------------------------------------------------------------------------

function yamlScalar(v) {
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return `[${v.map((x) => JSON.stringify(String(x))).join(', ')}]`;
  return JSON.stringify(String(v));
}

export function rewriteFrontmatter(raw, updates) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const m = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(\n|$)/);
  if (!m) {
    const lines = Object.entries(updates).map(([k, v]) => `${k}: ${yamlScalar(v)}`);
    return `---\n${lines.join('\n')}\n---\n\n${text}`;
  }
  const fmLines = m[1].split('\n');
  for (const [k, v] of Object.entries(updates)) {
    const re = new RegExp(`^(#\\s*)?${k}\\s*:.*$`);
    const idx = fmLines.findIndex((l) => re.test(l));
    const line = `${k}: ${yamlScalar(v)}`;
    if (idx === -1) fmLines.push(line);
    else fmLines[idx] = line;
  }
  return `---\n${fmLines.join('\n')}\n---${m[2]}${text.slice(m[0].length)}`;
}

// ---------------------------------------------------------------------------
// Core operations
// ---------------------------------------------------------------------------

function makeContext(opts) {
  const repoRoot = path.resolve(opts.repo || process.cwd());
  if (!fs.existsSync(repoRoot)) throw new Error(`Repository directory does not exist: ${repoRoot}`);
  const flow = loadFlow(repoRoot);
  const gitOk = isGitRepo(repoRoot);
  const willCommit =
    !opts.noCommit &&
    (opts.mode === 'prepare' || opts.mode === 'finalize' || (opts.mode === 'tick' && (opts.runner || 'dry-run') !== 'dry-run'));
  if (!gitOk && willCommit) {
    process.stderr.write(`aquila-step: ${repoRoot} is not a git work tree; continuing without commits.\n`);
  }
  if (gitOk && flow.branch && willCommit) {
    const current = (git(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD'], { allowFail: true }) || '').trim();
    if (current && current !== flow.branch) {
      throw new Error(`Flow commits must happen on "${flow.branch}" (current branch: "${current}").`);
    }
  }
  return { repoRoot, flow, git: gitOk, noCommit: opts.noCommit };
}

function getAgent(ctx, id) {
  if (!id) throw new Error('Missing <agent-id>.');
  if (id === HUMAN) throw new Error('"human" is the shared HITL inbox; humans triage queues/human/pending/ interactively.');
  const agent = ctx.flow.agents.find((a) => a.id === id);
  if (!agent) {
    throw new Error(`Unknown agent "${id}" (declared agents: ${ctx.flow.agents.map((a) => a.id).join(', ')}).`);
  }
  return agent;
}

function resolveAgentLayer(agent, fm) {
  if (agent.layer === 'implementation' || agent.layer === 'box') {
    const targets = [...asList(fm.target_slices), ...asList(fm.target_libraries)];
    if (targets.length === 0) return { label: 'architecture', implementation: false, raw: 'architecture' };
    const parsed = parseLayer(`box:${targets.join(',')}`);
    return { label: parsed.label, implementation: agent.layer === 'implementation', raw: parsed.label };
  }
  const parsed = parseLayer(agent.layer);
  return { label: parsed.label, implementation: false, raw: agent.layer };
}

function lockedTargets(ctx, fm) {
  const signoff = new Set(asList(fm.human_signoff));
  const out = [];
  for (const n of [...asList(fm.target_slices), ...asList(fm.target_libraries)]) {
    const box = resolveBox(ctx.repoRoot, n);
    const preset = box.frontmatter?.policy?.preset;
    if (box.exists && preset === 'locked' && !signoff.has(n)) out.push(n);
  }
  return out;
}

function eligibility(ctx, agent, msg) {
  const fm = msg.frontmatter;
  const deps = asList(fm.depends_on).map((d) => d.replace(/\.md$/i, ''));
  const doneDir = queueAbs(ctx, agent.id, 'done');
  const missing = deps.filter((d) => !fs.existsSync(path.join(doneDir, `${d}.md`)));
  if (missing.length > 0) return { eligible: false, why: `depends_on not yet done: ${missing.join(', ')}` };
  const resume = String(fm.resume_branch ?? 'none').trim();
  if (resume === 'none' || resume === '') {
    const lockedBy = [...asList(fm.target_slices), ...asList(fm.target_libraries)].filter(
      (n) => resolveBox(ctx.repoRoot, n).hasActivePlan,
    );
    if (lockedBy.length > 0) return { eligible: false, why: `active -plan.md lock on: ${lockedBy.join(', ')}` };
  }
  return { eligible: true, why: 'eligible' };
}

/** Decide what to do with the queue for `agent` without mutating anything. */
function planTick(ctx, agent) {
  const inProgress = listMessages(queueAbs(ctx, agent.id, 'in-progress'));
  if (inProgress.length > 0) return { action: 'busy', file: inProgress[0] };
  const skipped = [];
  for (const file of listMessages(queueAbs(ctx, agent.id, 'pending'))) {
    const rel = queueRel(agent.id, 'pending', file);
    const msg = readMessage(ctx, rel);
    const errors = msg.hasFrontmatter
      ? validateEnvelope(msg.frontmatter, { fileName: file, queueName: agent.id, agents: ctx.flow.agents })
      : ['missing YAML frontmatter envelope'];
    if (errors.length > 0) {
      return { action: 'escalate', file, rel, msg, reason: 'needs-clarification', audience: 'tech', note: `Rejected invalid queue envelope:\n${errors.map((e) => `- ${e}`).join('\n')}` };
    }
    const fm = msg.frontmatter;
    if (fm.turn > fm.max_turns) {
      return { action: 'escalate', file, rel, msg, reason: 'max-turns-exceeded', audience: 'any', note: `Circuit breaker: turn ${fm.turn} > max_turns ${fm.max_turns} on thread "${fm.thread_id}".` };
    }
    const locked = lockedTargets(ctx, fm);
    if (locked.length > 0) {
      return { action: 'escalate', file, rel, msg, reason: 'policy-locked', audience: 'any', note: `Targets locked boxes without explicit human_signoff: ${locked.join(', ')}.` };
    }
    const elig = eligibility(ctx, agent, msg);
    if (!elig.eligible) {
      skipped.push({ file, why: elig.why });
      continue;
    }
    return { action: 'claim', file, rel, msg, skipped };
  }
  return { action: 'idle', skipped };
}

function escalate(ctx, agent, plan, label = 'escalate') {
  const destRel = queueRel(HUMAN, 'pending', plan.file);
  const updates = {
    to: HUMAN,
    type: 'hitl-escalation',
    audience: plan.audience,
    reason: plan.reason,
    return_to: agent.id,
  };
  let rewritten = rewriteFrontmatter(plan.msg.raw, updates);
  rewritten = `${rewritten.replace(/\s*$/, '')}\n\n## Mailman Escalation (aquila-step.mjs)\n- Escalated from \`${plan.rel}\` to \`${destRel}\` (reason: \`${plan.reason}\`, audience: \`${plan.audience}\`, return_to: \`${agent.id}\`).\n- ${plan.note.replace(/\n/g, '\n  ')}\n- Zero LLM tokens spent. Record a decision under \`## Resolution\`, then re-queue to \`queues/${agent.id}/pending/\` (resetting \`to\`/\`type\` and \`turn\`) or archive to \`queues/human/done/\`.\n`;
  moveFile(ctx, plan.rel, destRel);
  fs.writeFileSync(path.join(ctx.repoRoot, destRel), rewritten, 'utf8');
  const committed = commitPaths(ctx, [plan.rel, destRel], `aquila-step(${agent.id}): ${label} ${plan.file.replace(/\.md$/, '')} -> human (${plan.reason})`);
  return { destRel, committed };
}

function collectThread(ctx, threadId, excludeRel) {
  if (!threadId) return [];
  const root = path.join(ctx.repoRoot, QUEUES_DIR);
  if (!fs.existsSync(root)) return [];
  const out = [];
  for (const q of fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    for (const state of AGENT_STATES) {
      for (const file of listMessages(path.join(root, q, state))) {
        const rel = queueRel(q, state, file);
        if (rel === excludeRel) continue;
        const msg = readMessage(ctx, rel);
        if (String(msg.frontmatter.thread_id ?? '') === threadId) out.push(msg);
      }
    }
  }
  out.sort((a, b) => (Number(a.frontmatter.turn) || 0) - (Number(b.frontmatter.turn) || 0) || (a.rel < b.rel ? -1 : 1));
  return out;
}

function runReadContext(ctx, layerLabel) {
  // Headless immunity: NEVER pass --interactive here (aquila-user.local.md stays invisible).
  const res = spawnSync(process.execPath, [READ_CONTEXT, '--repo', ctx.repoRoot, '--layer', layerLabel], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) throw new Error(`read-context.mjs --layer ${layerLabel} failed: ${(res.stderr || '').trim()}`);
  return res.stdout;
}

function loadSkill(ctx, skill) {
  const candidates = [
    path.join(ctx.repoRoot, '.agent', 'skills', skill, 'SKILL.md'),
    path.join(SKILLS_ROOT, skill, 'SKILL.md'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return { path: posix(path.relative(ctx.repoRoot, c)) || c, content: fs.readFileSync(c, 'utf8') };
  }
  return { path: null, content: `(Skill "${skill}" not found under .agent/skills/${skill}/SKILL.md — follow the claimed message using your layer contracts only.)` };
}

export function buildBundle(ctx, agent, claimedRel, msg) {
  if (!msg) msg = { raw: '_No claimed message: scheduled poll tick (agent sets `poll: true`)._', frontmatter: { thread_id: '', turn: 0 } };
  const layer = resolveAgentLayer(agent, msg.frontmatter);
  const skill = loadSkill(ctx, agent.skill);
  const thread = collectThread(ctx, String(msg.frontmatter.thread_id ?? ''), claimedRel);
  const context = runReadContext(ctx, layer.label);
  const canMessage = agent.canMessage.length > 0 ? agent.canMessage.join(', ') : '(none)';
  const nextTurn = (Number(msg.frontmatter.turn) || 1) + 1;
  const parts = [
    `# Aquila Flow Prompt Bundle (\`${AQUILA_VERSION}\`)`,
    '',
    `- **Agent:** \`${agent.id}\` (skill \`${agent.skill}\`, trigger \`${agent.trigger}\`)`,
    `- **Context Layer:** \`${layer.label}\`${layer.implementation ? ' (implementation mode: host glue writes allowed)' : ''}`,
    `- **Claimed Message:** \`${claimedRel ?? '(none — poll tick)'}\``,
    `- **May Message:** ${canMessage} (write new envelopes ONLY into \`agentic-development/queues/<target>/pending/\`, ${claimedRel ? `\`thread_id: "${msg.frontmatter.thread_id}"\`, \`turn: ${nextTurn}\`` : 'fresh `thread_id`, `turn: 1`'})`,
    agent.usesWorktree && ctx.flow.worktree ? `- **Isolated Worktree:** \`${ctx.flow.worktree}\` (execute ALL code, tests, and migrations there)` : null,
    '',
    '## Mailman Rules (non-negotiable)',
    '1. You are running **headless**: never read `aquila-user.local.md`; your outputs must be deterministic regardless of machine.',
    `2. Stay inside layer \`${layer.label}\`; \`layer-guard.mjs --verify-git\` rejects any out-of-layer mutation at finalize.`,
    '3. Record your outcome under `## Resolution` in the claimed file. Do **not** move it to `done/` — `aquila-step.mjs --finalize` does that.',
    '4. To escalate the claimed item itself, rewrite ITS frontmatter to `to: human`, `type: hitl-escalation`, `audience`, `reason`, `return_to` (only if `human` is in your can_message); finalize routes it to `queues/human/pending/`. For side questions, drop a NEW envelope instead.',
    '5. Never edit `agentic-development/aquila-flow.md`, `.agent/skills/`, or other agents\' queues except outbound `pending/` drops.',
    '',
    `## 1. Skill Instructions (${skill.path ?? agent.skill})`,
    skill.content.trim(),
    '',
    `## 2. Claimed Message (${claimedRel})`,
    msg.raw.trim(),
    '',
    `## 3. Prior Thread Messages (thread_id: ${msg.frontmatter.thread_id})`,
    thread.length === 0 ? '_None._' : thread.map((t) => `### ${t.rel}\n${t.raw.trim()}`).join('\n\n'),
    '',
    `## 4. Blindfolded Context (read-context.mjs --layer ${layer.label})`,
    context.trim(),
    '',
  ].filter((l) => l !== null);
  return { layer, bundle: parts.join('\n') };
}

function log(agent, text) {
  process.stderr.write(`aquila-step(${agent.id}): ${text}\n`);
}

function doPrepare(ctx, agent, { dryRun = false } = {}) {
  const plan = planTick(ctx, agent);
  if (plan.action === 'busy') {
    log(agent, `BUSY: single-worker lock active (${queueRel(agent.id, 'in-progress', plan.file)})`);
    return { status: 'busy', file: plan.file };
  }
  if (plan.action === 'idle') {
    for (const s of plan.skipped) log(agent, `SKIP ${s.file}: ${s.why}`);
    if (agent.poll) {
      const { layer, bundle } = buildBundle(ctx, agent, null, null);
      log(agent, `POLL: no pending items; scheduled poll tick (layer ${layer.label})${dryRun ? ' [dry-run]' : ''}`);
      return { status: 'poll', layer: layer.label, implementation: layer.implementation, bundle };
    }
    log(agent, 'IDLE: no eligible pending items');
    return { status: 'idle', skipped: plan.skipped };
  }
  if (plan.action === 'escalate') {
    if (dryRun) {
      log(agent, `DRY-RUN: would escalate ${plan.rel} -> ${queueRel(HUMAN, 'pending', plan.file)} (${plan.reason})`);
      return { status: 'would-escalate', file: plan.file, reason: plan.reason };
    }
    const res = escalate(ctx, agent, plan);
    log(agent, `ESCALATED ${plan.file} -> ${res.destRel} (reason: ${plan.reason}; zero LLM tokens)${res.committed ? ' [committed]' : ''}`);
    return { status: 'escalated', file: plan.file, reason: plan.reason, dest: res.destRel };
  }
  for (const s of plan.skipped) log(agent, `SKIP ${s.file}: ${s.why}`);
  if (dryRun) {
    const { layer, bundle } = buildBundle(ctx, agent, plan.rel, plan.msg);
    log(agent, `DRY-RUN: would claim ${plan.rel} (layer ${layer.label}); no files moved`);
    return { status: 'would-claim', file: plan.file, layer: layer.label, bundle };
  }
  const claimedRel = queueRel(agent.id, 'in-progress', plan.file);
  moveFile(ctx, plan.rel, claimedRel);
  const committed = commitPaths(ctx, [plan.rel, claimedRel], `aquila-step(${agent.id}): claim ${plan.file.replace(/\.md$/, '')}`);
  log(agent, `CLAIMED ${plan.file} -> ${claimedRel}${committed ? ' [committed]' : ''}`);
  const msg = readMessage(ctx, claimedRel);
  const { layer, bundle } = buildBundle(ctx, agent, claimedRel, msg);
  return { status: 'claimed', file: plan.file, claimed: claimedRel, layer: layer.label, implementation: layer.implementation, bundle };
}

function verifyGuardEnvelopesLint(ctx, agent, layer, opts, { allowPurposeWrites = false } = {}) {
  if (ctx.git) {
    const guardArgs = [LAYER_GUARD, '--verify-git', '--repo', ctx.repoRoot, '--layer', layer.label, '--agent', agent.id];
    if (agent.canMessage.length > 0) guardArgs.push('--can-message', agent.canMessage.join(','));
    if (layer.implementation) guardArgs.push('--implementation');
    if (agent.allowPurposeWrites || allowPurposeWrites) guardArgs.push('--allow-purpose-writes');
    const guard = spawnSync(process.execPath, guardArgs, { encoding: 'utf8' });
    process.stderr.write(guard.stdout || '');
    process.stderr.write(guard.stderr || '');
    if (guard.status !== 0) {
      log(agent, `FINALIZE REJECTED: layer-guard found out-of-layer mutations (layer ${layer.label}); nothing moved or committed.`);
      return { status: 'guard-failed', code: 1 };
    }
  }
  const envelopeErrors = [];
  for (const c of changedPaths(ctx)) {
    const m = c.path.match(/^agentic-development\/queues\/([^/]+)\/pending\/([^/]+\.md)$/);
    if (!m || c.status.includes('D')) continue;
    const out = readMessage(ctx, c.path);
    const errs = out.hasFrontmatter
      ? validateEnvelope(out.frontmatter, { fileName: m[2], queueName: m[1], agents: ctx.flow.agents })
      : ['missing YAML frontmatter envelope'];
    for (const e of errs) envelopeErrors.push(`${c.path}: ${e}`);
  }
  if (envelopeErrors.length > 0) {
    log(agent, `FINALIZE REJECTED: invalid outbound envelope(s):\n  - ${envelopeErrors.join('\n  - ')}`);
    return { status: 'envelope-invalid', code: 1 };
  }
  if (ctx.flow.lintCommand && !opts.skipLint) {
    const lint = spawnSync(ctx.flow.lintCommand, { cwd: ctx.repoRoot, shell: true, encoding: 'utf8' });
    if (lint.status !== 0) {
      process.stderr.write(lint.stdout || '');
      process.stderr.write(lint.stderr || '');
      log(agent, `FINALIZE REJECTED: lint_command failed (${ctx.flow.lintCommand}).`);
      return { status: 'lint-failed', code: 1 };
    }
  }
  return null;
}

function finalizePoll(ctx, agent, opts) {
  const layer = resolveAgentLayer(agent, {});
  const failure = verifyGuardEnvelopesLint(ctx, agent, layer, opts);
  if (failure) return failure;
  const committed = commitPaths(ctx, changedPaths(ctx).map((c) => c.path), `aquila-step(${agent.id}): finalize poll tick`);
  log(agent, `FINALIZED poll tick${committed ? ' [committed]' : ''}`);
  return { status: 'finalized-poll', code: 0 };
}

function doFinalize(ctx, agent, opts) {
  const inProgress = listMessages(queueAbs(ctx, agent.id, 'in-progress'));
  let file;
  let claimedRel;
  let preMovedRel = null;
  if (inProgress.length === 0) {
    // The agent may have moved its claimed item straight to queues/human/pending/ itself.
    const changes = changedPaths(ctx);
    const deleted = new Set(
      changes
        .filter((c) => c.status.includes('D'))
        .map((c) => c.path.match(new RegExp(`^${QUEUES_DIR}/${agent.id}/in-progress/([^/]+\\.md)$`)))
        .filter(Boolean)
        .map((m) => m[1]),
    );
    const moved = changes.find((c) => {
      const m = c.path.match(new RegExp(`^${QUEUES_DIR}/${HUMAN}/pending/([^/]+\\.md)$`));
      return m && !c.status.includes('D') && deleted.has(m[1]);
    });
    if (!moved) {
      if (agent.poll && changes.length > 0) return finalizePoll(ctx, agent, opts);
      log(agent, 'NOTHING TO FINALIZE: in-progress/ is empty');
      return { status: 'nothing', code: 0 };
    }
    preMovedRel = moved.path;
    file = path.posix.basename(moved.path);
    claimedRel = queueRel(agent.id, 'in-progress', file);
  } else {
    file = inProgress[0];
    claimedRel = queueRel(agent.id, 'in-progress', file);
  }
  const msg = readMessage(ctx, preMovedRel || claimedRel);
  const layer = resolveAgentLayer(agent, msg.frontmatter);

  const failure = verifyGuardEnvelopesLint(ctx, agent, layer, opts, {
    allowPurposeWrites: msg.frontmatter.purposes_graduation === true,
  });
  if (failure) return failure;

  const doneRel = queueRel(agent.id, 'done', file);
  const humanRel = queueRel(HUMAN, 'pending', file);
  let destRel = preMovedRel || doneRel;
  const escalatesClaim = preMovedRel !== null || String(msg.frontmatter.to ?? '') === HUMAN;
  if (escalatesClaim) {
    if (!agent.canMessage.includes(HUMAN)) {
      log(agent, `FINALIZE REJECTED: agent "${agent.id}" may not escalate to "human" (can_message: [${agent.canMessage.join(', ')}]).`);
      return { status: 'escalation-forbidden', code: 1 };
    }
    const errs = validateEnvelope(msg.frontmatter, { fileName: file, queueName: HUMAN, agents: ctx.flow.agents });
    if (errs.length > 0) {
      log(agent, `FINALIZE REJECTED: claimed item rewritten for escalation has an invalid envelope:\n  - ${errs.join('\n  - ')}`);
      return { status: 'envelope-invalid', code: 1 };
    }
    destRel = preMovedRel || humanRel;
  }
  if (!preMovedRel && fs.existsSync(path.join(ctx.repoRoot, claimedRel))) moveFile(ctx, claimedRel, destRel);
  const paths = ctx.git ? changedPaths(ctx).map((c) => c.path) : [];
  const committed = commitPaths(ctx, [...paths, claimedRel, destRel], `aquila-step(${agent.id}): finalize ${file.replace(/\.md$/, '')}${escalatesClaim ? ' -> human' : ''}`);
  log(agent, `FINALIZED ${file} -> ${destRel}${committed ? ' [committed]' : ''}`);
  return { status: escalatesClaim ? 'finalized-escalated' : 'finalized', code: 0, done: destRel };
}

function runnerCommand(ctx, runner) {
  const override = ctx.flow.runners && ctx.flow.runners[runner];
  return override ? String(override) : DEFAULT_RUNNER_COMMANDS[runner];
}

function doTick(ctx, agent, opts) {
  const runner = opts.runner || 'dry-run';
  if (runner === 'dry-run') {
    const res = doPrepare(ctx, agent, { dryRun: true });
    if (res.bundle) process.stdout.write(`${res.bundle}\n`);
    return 0;
  }
  const prep = doPrepare(ctx, agent);
  if (prep.status !== 'claimed') return 0;
  const bundlePath = path.join(os.tmpdir(), `aquila-step-${agent.id}-${prep.file}`);
  fs.writeFileSync(bundlePath, prep.bundle, 'utf8');
  const cmdTemplate = runnerCommand(ctx, runner);
  const usesFile = cmdTemplate.includes('{bundle}');
  const cmd = cmdTemplate.replace(/\{bundle\}/g, bundlePath);
  log(agent, `RUNNER ${runner}: ${cmd}`);
  const env = {
    ...process.env,
    AQUILA_LAYER: prep.layer,
    AQUILA_CAN_MESSAGE: agent.canMessage.join(','),
    AQUILA_AGENT: agent.id,
    AQUILA_REPO: ctx.repoRoot,
    AQUILA_IMPLEMENTATION: prep.implementation ? '1' : '0',
  };
  delete env.AQUILA_INTERACTIVE;
  const res = spawnSync(cmd, {
    cwd: ctx.repoRoot,
    shell: true,
    env,
    input: usesFile ? undefined : prep.bundle,
    stdio: usesFile ? ['ignore', 'inherit', 'inherit'] : ['pipe', 'inherit', 'inherit'],
  });
  if (res.status !== 0) {
    const msg = readMessage(ctx, prep.claimed);
    const out = escalate(
      ctx,
      agent,
      { file: prep.file, rel: prep.claimed, msg, reason: 'needs-clarification', audience: 'tech', note: `Runner "${runner}" exited with code ${res.status ?? 'null'}${res.error ? ` (${res.error.message})` : ''}; inspect the working tree before retrying.` },
      'runner-failed',
    );
    log(agent, `RUNNER FAILED -> escalated to ${out.destRel}`);
    return 1;
  }
  return doFinalize(ctx, agent, opts).code;
}

function doStatus(ctx, opts) {
  const rows = [];
  for (const a of ctx.flow.agents) {
    const counts = Object.fromEntries(AGENT_STATES.map((s) => [s, listMessages(queueAbs(ctx, a.id, s)).length]));
    rows.push({ id: a.id, skill: a.skill, layer: a.layer, trigger: a.trigger, canMessage: a.canMessage, ...counts });
  }
  const humanPending = listMessages(queueAbs(ctx, HUMAN, 'pending')).map((f) => {
    const m = readMessage(ctx, queueRel(HUMAN, 'pending', f));
    return { file: f, audience: m.frontmatter.audience ?? null, reason: m.frontmatter.reason ?? null, return_to: m.frontmatter.return_to ?? null };
  });
  const humanDone = listMessages(queueAbs(ctx, HUMAN, 'done')).length;
  if (opts.json) {
    console.log(JSON.stringify({ version: AQUILA_VERSION, preset: ctx.flow.preset, agents: rows, human: { pending: humanPending, done: humanDone } }, null, 2));
    return 0;
  }
  console.log(`Aquila Flow (${AQUILA_VERSION}) — preset: ${ctx.flow.preset}`);
  for (const r of rows) {
    console.log(`  ${r.id.padEnd(18)} ${String(r.layer).padEnd(16)} pending ${r.pending}  in-progress ${r['in-progress']}  done ${r.done}  -> [${r.canMessage.join(', ')}]`);
  }
  console.log(`  ${'human'.padEnd(18)} ${'HITL inbox'.padEnd(16)} pending ${humanPending.length}  done ${humanDone}`);
  for (const h of humanPending) console.log(`    - ${h.file} (audience: ${h.audience}, reason: ${h.reason}, return_to: ${h.return_to})`);
  return 0;
}

function doValidate(ctx) {
  const problems = [];
  const root = path.join(ctx.repoRoot, QUEUES_DIR);
  const known = new Set([...ctx.flow.agents.map((a) => a.id), HUMAN]);
  if (fs.existsSync(root)) {
    for (const q of fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
      if (!known.has(q)) problems.push(`${QUEUES_DIR}/${q}/: queue folder has no matching agent in ${FLOW_FILE}`);
      const states = q === HUMAN ? HUMAN_STATES : AGENT_STATES;
      for (const s of fs.readdirSync(path.join(root, q), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
        if (!states.includes(s)) problems.push(`${QUEUES_DIR}/${q}/${s}/: invalid state folder (expected ${states.join(', ')})`);
      }
      for (const s of states) {
        const files = listMessages(path.join(root, q, s));
        if (s === 'in-progress' && files.length > 1) problems.push(`${QUEUES_DIR}/${q}/in-progress/: ${files.length} items violate concurrency: 1`);
        for (const f of files) {
          const msg = readMessage(ctx, queueRel(q, s, f));
          const errs = msg.hasFrontmatter
            ? validateEnvelope(msg.frontmatter, { fileName: f, queueName: q, agents: ctx.flow.agents })
            : ['missing YAML frontmatter envelope'];
          for (const e of errs) problems.push(`${queueRel(q, s, f)}: ${e}`);
        }
      }
    }
  }
  if (problems.length === 0) {
    console.log(`aquila-step: Flow VALID (${ctx.flow.agents.length} agents, preset ${ctx.flow.preset})`);
    return 0;
  }
  console.error(`aquila-step: Flow INVALID (${problems.length} problem(s)):`);
  for (const p of problems) console.error(`  - ${p}`);
  return 1;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printUsage();
    return 0;
  }
  const ctx = makeContext(opts);
  if (opts.mode === 'status') return doStatus(ctx, opts);
  if (opts.mode === 'validate') return doValidate(ctx);
  const agent = getAgent(ctx, opts.agent);
  if (opts.mode === 'prepare') {
    const res = doPrepare(ctx, agent);
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else if (res.bundle) {
      process.stdout.write(`${res.bundle}\n`);
    }
    return 0;
  }
  if (opts.mode === 'finalize') return doFinalize(ctx, agent, opts).code;
  return doTick(ctx, agent, opts);
}

try {
  process.exitCode = main();
} catch (err) {
  console.error(`aquila-step error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
