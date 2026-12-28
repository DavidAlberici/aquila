#!/usr/bin/env node
/**
 * Aquila Layer Guard (`0.7.20261228`)
 * Zero-dependency, CLI-agnostic write/read verifier for the canonical Aquila
 * Core context layers (shared spec: `layers-spec.mjs`).
 *
 * Mode 1 — Git Diff Verification (authoritative, catches Edit tools AND sneaky
 * shell mutations identically across OpenCode, Claude Code, Codex CLI, Gemini CLI):
 *   node layer-guard.mjs --verify-git --layer <layer> [--can-message q1,q2]
 *        [--agent <id>] [--since <git-ref>] [--allow <glob,...>]
 *        [--allow-purpose-writes] [--repo <path>] [--json]
 *   Exit 0 = clean, 1 = out-of-layer mutations (violating paths listed).
 *
 * Mode 2 — Optional Native CLI Hook Adapter (best-effort pre-flight):
 *   AQUILA_LAYER=<layer> [AQUILA_CAN_MESSAGE=q1,q2] [AQUILA_AGENT=<id>] \
 *     node layer-guard.mjs --check-hook-stdin   < tool-call.json
 *   Compatible with Claude Code `PreToolUse` and Gemini CLI `BeforeTool` payloads.
 *   Exit 0 = allowed / not applicable, 2 = forbidden (reason on stderr).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  AQUILA_VERSION,
  buildLayerPolicy,
  parseLayer,
  toPosix,
  toRepoRelative,
} from './layers-spec.mjs';

function printUsage() {
  console.log(`Aquila Layer Guard (${AQUILA_VERSION})

Usage:
  node layer-guard.mjs --verify-git --layer <layer> [options]
  AQUILA_LAYER=<layer> node layer-guard.mjs --check-hook-stdin < payload.json

Layers: product | personas | architecture | box:<name>[,<name>] | implementation:<name>[,<name>]

Options:
  --repo <path>              Repository root (default: cwd)
  --can-message <q1,q2>      Agent queues this agent may drop pending/*.md messages into
  --agent <id>               Running Flow agent id (permits its own pending -> in-progress -> done moves)
  --since <git-ref>          Also verify files changed in commits <ref>..HEAD (e.g. dev in <repo-cteo>)
  --allow <glob,...>         Extra repo-relative write globs (repeatable)
  --allow-purpose-writes     Permit aquila-purposes.md writes (product front door / atomic graduation)
  --implementation           Box layer may also write host glue paths from aquila-rules.md
  --interactive              Interactive session (hook mode: aquila-user.local.md readable)
  --json                     Machine-readable output (verify mode)
  -h, --help                 Show this help message`);
}

function splitCsv(values) {
  const out = [];
  for (const v of values) {
    for (const part of String(v || '').split(',')) {
      const t = part.trim();
      if (t && !out.includes(t)) out.push(t);
    }
  }
  return out;
}

function parseArgs(argv) {
  const opts = {
    mode: null,
    repo: null,
    layer: null,
    canMessage: [],
    agent: null,
    since: null,
    allow: [],
    allowPurposeWrites: false,
    implementation: false,
    interactive: false,
    json: false,
    help: false,
  };
  const takeValue = (i, flag) => {
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) {
      throw new Error(`Missing value for ${flag}`);
    }
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const eq = a.indexOf('=');
    const flag = a.startsWith('--') && eq !== -1 ? a.slice(0, eq) : a;
    const inline = a.startsWith('--') && eq !== -1 ? a.slice(eq + 1) : null;
    const val = () => (inline !== null ? inline : takeValue(i++, flag));
    switch (flag) {
      case '-h':
      case '--help':
        opts.help = true;
        break;
      case '--verify-git':
        opts.mode = 'verify';
        break;
      case '--check-hook-stdin':
        opts.mode = 'hook';
        break;
      case '--repo':
        opts.repo = val();
        break;
      case '--layer':
        opts.layer = val();
        break;
      case '--can-message':
        opts.canMessage.push(val());
        break;
      case '--agent':
        opts.agent = val();
        break;
      case '--since':
        opts.since = val();
        break;
      case '--allow':
        opts.allow.push(val());
        break;
      case '--allow-purpose-writes':
        opts.allowPurposeWrites = true;
        break;
      case '--implementation':
        opts.implementation = true;
        break;
      case '--interactive':
        opts.interactive = true;
        break;
      case '--json':
        opts.json = true;
        break;
      default:
        throw new Error(`Unknown argument: ${a}`);
    }
  }
  opts.canMessage = splitCsv(opts.canMessage);
  opts.allow = splitCsv(opts.allow);
  return opts;
}

function resolveLayer(rawLayer, implementationFlag) {
  const layer = parseLayer(rawLayer);
  if (implementationFlag && layer.kind === 'box') layer.implementation = true;
  return layer;
}

// ---------------------------------------------------------------------------
// Mode 1: git diff verification
// ---------------------------------------------------------------------------

function git(repoRoot, args) {
  return execFileSync('git', ['-C', repoRoot, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
}

/** Parse `git status --porcelain=v1 -z` into `{ path, kind }` (kind: A | M | D). */
export function parseGitStatusZ(raw) {
  const entries = [];
  const tokens = raw.split('\0');
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok || tok.length < 4) continue;
    const xy = tok.slice(0, 2);
    const p = toPosix(tok.slice(3));
    if (xy.includes('R') || xy.includes('C')) {
      const orig = toPosix(tokens[++i] || '');
      entries.push({ path: p, kind: 'A', status: xy });
      if (xy.includes('R') && orig) entries.push({ path: orig, kind: 'D', status: xy });
      continue;
    }
    let kind = 'M';
    if (xy === '??' || xy.includes('A')) kind = 'A';
    else if (xy.includes('D')) kind = 'D';
    entries.push({ path: p, kind, status: xy });
  }
  return entries;
}

function collectChanges(repoRoot, since) {
  const byPath = new Map();
  const add = (e) => {
    const prev = byPath.get(e.path);
    // Prefer the most "creative" classification when a path appears twice.
    if (!prev || (prev.kind === 'M' && e.kind !== 'M')) byPath.set(e.path, e);
  };
  if (since) {
    const raw = git(repoRoot, ['diff', '--name-status', '-z', '--no-renames', `${since}`, 'HEAD']);
    const toks = raw.split('\0').filter((t) => t !== '');
    for (let i = 0; i + 1 < toks.length; i += 2) {
      const code = toks[i][0];
      add({ path: toPosix(toks[i + 1]), kind: code === 'A' ? 'A' : code === 'D' ? 'D' : 'M', status: `${code} (committed)` });
    }
  }
  const status = git(repoRoot, ['status', '--porcelain=v1', '-z', '--untracked-files=all']);
  for (const e of parseGitStatusZ(status)) add(e);
  return Array.from(byPath.values()).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

function runVerify(opts) {
  if (!opts.layer) throw new Error('--verify-git requires --layer <layer>');
  const repoRoot = path.resolve(opts.repo || process.cwd());
  try {
    git(repoRoot, ['rev-parse', '--is-inside-work-tree']);
  } catch {
    throw new Error(`Not a git work tree: ${repoRoot}`);
  }
  const layer = resolveLayer(opts.layer, opts.implementation);
  const policy = buildLayerPolicy(repoRoot, layer, {
    canMessage: opts.canMessage,
    agentId: opts.agent,
    allowPurposeWrites: opts.allowPurposeWrites,
    extraWrites: opts.allow,
  });
  const changes = collectChanges(repoRoot, opts.since);
  const results = changes.map((c) => ({ ...c, ...policy.checkWrite(c.path, c.kind) }));
  const violations = results.filter((r) => !r.allowed);

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          ok: violations.length === 0,
          layer: layer.label,
          implementation: layer.implementation,
          canMessage: opts.canMessage,
          agent: opts.agent,
          checked: results.length,
          violations: violations.map(({ path: p, kind, reason }) => ({ path: p, kind, reason })),
          allowed: results.filter((r) => r.allowed).map(({ path: p, kind, reason }) => ({ path: p, kind, reason })),
        },
        null,
        2,
      ),
    );
  } else if (violations.length === 0) {
    console.log(`aquila layer-guard: PASS (layer ${layer.label}, ${results.length} changed path(s) verified)`);
    for (const r of results) console.log(`  [OK] ${r.kind} ${r.path} — ${r.reason}`);
  } else {
    console.error(
      `aquila layer-guard: FAIL (layer ${layer.label}) — ${violations.length} out-of-layer mutation(s) of ${results.length} changed path(s):`,
    );
    for (const v of violations) console.error(`  [VIOLATION] ${v.kind} ${v.path} — ${v.reason}`);
  }
  return violations.length === 0 ? 0 : 1;
}

// ---------------------------------------------------------------------------
// Mode 2: native CLI hook adapter
// ---------------------------------------------------------------------------

const WRITE_TOOLS = new Set([
  // Claude Code
  'write',
  'edit',
  'multiedit',
  'notebookedit',
  // Gemini CLI
  'write_file',
  'replace',
  'edit_file',
  // Generic / OpenCode-style
  'create_file',
  'apply_patch',
  'patch',
  'delete_file',
  'move_file',
]);
const READ_TOOLS = new Set(['read', 'read_file', 'read_many_files', 'view', 'cat', 'notebookread']);
const SEARCH_TOOLS = new Set(['glob', 'grep', 'ls', 'list_directory', 'search_file_content', 'find']);

function classifyTool(name) {
  const n = String(name || '').trim().toLowerCase();
  if (WRITE_TOOLS.has(n)) return 'write';
  if (READ_TOOLS.has(n)) return 'read';
  if (SEARCH_TOOLS.has(n)) return 'search';
  return null;
}

function extractPaths(input) {
  if (!input || typeof input !== 'object') return [];
  const out = [];
  for (const key of ['file_path', 'absolute_path', 'notebook_path', 'path', 'filePath', 'target_file', 'dir_path']) {
    if (typeof input[key] === 'string' && input[key].trim()) out.push(input[key].trim());
  }
  if (Array.isArray(input.paths)) {
    for (const p of input.paths) if (typeof p === 'string' && p.trim()) out.push(p.trim());
  }
  return out;
}

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function runHook(opts) {
  const rawLayer = opts.layer || process.env.AQUILA_LAYER;
  if (!rawLayer) return 0; // Not running under an Aquila layer: not applicable.
  const layer = resolveLayer(rawLayer, opts.implementation || process.env.AQUILA_IMPLEMENTATION === '1');
  const raw = readStdin();
  let payload;
  try {
    payload = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    process.stderr.write('aquila layer-guard: could not parse hook payload JSON from stdin; allowing (not applicable).\n');
    return 0;
  }
  const toolName = payload.tool_name ?? payload.toolName ?? payload.tool ?? payload.name;
  const toolInput = payload.tool_input ?? payload.toolInput ?? payload.input ?? payload.args ?? {};
  const toolClass = classifyTool(toolName);
  if (!toolClass) return 0;

  const repoRoot = path.resolve(opts.repo || process.env.AQUILA_REPO || payload.cwd || process.cwd());
  const policy = buildLayerPolicy(repoRoot, layer, {
    canMessage: splitCsv([...(opts.canMessage || []), process.env.AQUILA_CAN_MESSAGE || '']),
    agentId: opts.agent || process.env.AQUILA_AGENT || null,
    allowPurposeWrites: opts.allowPurposeWrites || process.env.AQUILA_ALLOW_PURPOSE_WRITES === '1',
    interactive: opts.interactive || process.env.AQUILA_INTERACTIVE === '1',
    extraWrites: splitCsv([...(opts.allow || []), process.env.AQUILA_EXTRA_WRITES || '']),
  });

  for (const rawPath of extractPaths(toolInput)) {
    const rel = toRepoRelative(repoRoot, rawPath);
    if (rel === null) continue; // Outside the governed repository.
    let verdict;
    if (toolClass === 'write') {
      const exists = fs.existsSync(path.resolve(repoRoot, rel));
      verdict = policy.checkWrite(rel, exists ? 'M' : 'A');
    } else if (toolClass === 'read') {
      verdict = policy.checkRead(rel);
    } else {
      // Search tools: probe a hypothetical internal source file beneath the searched path.
      const probe = rel === '.' ? '__aquila_probe__.ts' : `${rel.replace(/\/+$/, '')}/__aquila_probe__.ts`;
      verdict = policy.checkRead(probe);
      if (verdict.allowed) verdict = policy.checkRead(rel === '.' ? '__aquila_probe__.ts' : rel);
    }
    if (!verdict.allowed) {
      process.stderr.write(
        `aquila layer-guard: BLOCKED ${toolClass} of "${rel}" (tool ${toolName}) under layer "${layer.label}": ${verdict.reason}.\n` +
          'Stay inside your Aquila context layer; emit a queue message instead of touching out-of-layer files.\n',
      );
      return 2;
    }
  }
  return 0;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.mode) {
    printUsage();
    return opts.help ? 0 : 1;
  }
  return opts.mode === 'verify' ? runVerify(opts) : runHook(opts);
}

try {
  process.exitCode = main();
} catch (err) {
  console.error(`aquila layer-guard error: ${err instanceof Error ? err.message : String(err)}`);
  // Fail closed in hook mode (exit 2 blocks the tool call); verification errors exit 1.
  process.exitCode = process.argv.includes('--check-hook-stdin') ? 2 : 1;
}
