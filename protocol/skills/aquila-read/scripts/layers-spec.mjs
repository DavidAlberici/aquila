/**
 * Aquila Canonical Context Layers Spec (`0.7.20261228`)
 *
 * Single zero-dependency source of truth for the four Aquila Core context
 * layers, imported by both `read-context.mjs` (what a layer may READ) and
 * `layer-guard.mjs` (what a layer may WRITE / is blindfolded from).
 *
 * | Layer          | reads                                                     | writes (allow-list)                                   |
 * | :------------- | :-------------------------------------------------------- | :---------------------------------------------------- |
 * | `product`      | `aquila-purposes.md`                                      | none (unless `--allow-purpose-writes`) + queue msgs   |
 * | `personas`     | `aquila-purposes.md` + `aquila-personas/*.md`             | `aquila-personas/*.md` + queue msgs                   |
 * | `architecture` | purposes + library/slice/capability contracts (+barrels)  | `aquila-purposes.md` + queue msgs                     |
 * | `box:<name>`   | `aquila-rules.md` + target box files + dependency barrels | target box files, migrations, host glue (impl. mode)  |
 *
 * Optional Aquila Flow queue transitions (`agentic-development/queues/`) are
 * layered on top via `canMessage` (outbound `pending/` drops) and `agentId`
 * (own `pending/ -> in-progress/ -> done/` moves).
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from './yaml-lite.mjs';

export const AQUILA_VERSION = '0.7.20261228';
export const CORE_LAYERS = ['product', 'personas', 'architecture', 'box'];
export const DEFAULT_LAYER = 'architecture';
export const LOCAL_PROFILE_FILE = 'aquila-user.local.md';
export const QUEUES_ROOT = 'agentic-development/queues';
export const BOX_NAME_RE = /^[a-z][a-z0-9_]*$/;
export const AGENT_ID_RE = /^[a-z][a-z0-9-]*$/;

/** Default migration folders a `box:<name>` layer may touch (stack-agnostic). */
export const DEFAULT_MIGRATION_GLOBS = [
  'migrations/**',
  'db/migrations/**',
  'database/migrations/**',
  'sql/migrations/**',
  'supabase/migrations/**',
  'prisma/migrations/**',
  'drizzle/**',
  'flyway/**',
];

/** Contract files that stay readable even inside blindfolded box trees. */
export const CONTRACT_READ_GLOBS = [
  'aquila-slices/**/aquila-slice-*.md',
  'aquila-slices/**/capabilities/*.md',
  'aquila-slices/**/aquila-*purposes*.md',
  'aquila-libraries/**/aquila-library-*.md',
];

export const BARREL_READ_GLOBS = ['aquila-slices/*/index.*', 'aquila-libraries/*/index.*'];

const BOX_TREES = ['aquila-slices/**', 'aquila-libraries/**'];

// ---------------------------------------------------------------------------
// Glob matching (zero-dependency; POSIX-style relative paths)
// ---------------------------------------------------------------------------

const globCache = new Map();

export function globToRegExp(glob) {
  if (globCache.has(glob)) return globCache.get(glob);
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*') {
      if (glob[i + 1] === '*') {
        const followedBySlash = glob[i + 2] === '/';
        re += followedBySlash ? '(?:.*/)?' : '.*';
        i += followedBySlash ? 2 : 1;
      } else {
        re += '[^/]*';
      }
    } else if (ch === '?') {
      re += '[^/]';
    } else if ('\\^$+.()|{}[]'.includes(ch)) {
      re += `\\${ch}`;
    } else {
      re += ch;
    }
  }
  const compiled = new RegExp(`^${re}$`, process.platform === 'win32' ? 'i' : '');
  globCache.set(glob, compiled);
  return compiled;
}

export function matchesAny(relPath, globs) {
  return globs.find((g) => globToRegExp(g).test(relPath)) ?? null;
}

export function toPosix(p) {
  return String(p || '').replace(/\\/g, '/');
}

/**
 * Normalize any (absolute or relative) path to a repo-relative POSIX path.
 * Returns `null` when the path escapes the repository root.
 */
export function toRepoRelative(repoRoot, rawPath) {
  if (!rawPath) return null;
  const abs = path.isAbsolute(rawPath) ? rawPath : path.resolve(repoRoot, rawPath);
  let rel = path.relative(repoRoot, abs);
  if (process.platform === 'win32' && /^[a-zA-Z]:/.test(rel)) return null;
  rel = toPosix(rel);
  if (rel === '') return '.';
  if (rel === '..' || rel.startsWith('../')) return null;
  return rel.replace(/^\.\//, '');
}

// ---------------------------------------------------------------------------
// Layer parsing
// ---------------------------------------------------------------------------

function parseBoxList(raw, flagName) {
  const names = String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (names.length === 0) {
    throw new Error(`Layer "${flagName}" requires at least one box name (e.g. "box:order_checkout").`);
  }
  for (const n of names) {
    if (!BOX_NAME_RE.test(n)) {
      throw new Error(`Invalid box name "${n}" in layer "${flagName}" (expected bare snake_case slice/library name).`);
    }
  }
  return Array.from(new Set(names));
}

/**
 * Parse a `--layer` value.
 *   product | personas | architecture | box:<a>[,<b>] | implementation[:<a>,<b>]
 * `implementation` is the Aquila Flow alias for `box:<targets>` + host glue writes.
 */
export function parseLayer(raw, { boxes = [] } = {}) {
  const value = String(raw ?? DEFAULT_LAYER).trim();
  if (value === 'product' || value === 'personas' || value === 'architecture') {
    return { kind: value, boxes: [], implementation: false, label: value };
  }
  if (value.startsWith('box:')) {
    const list = parseBoxList(value.slice(4), value);
    return { kind: 'box', boxes: list, implementation: false, label: `box:${list.join(',')}` };
  }
  if (value === 'implementation' || value.startsWith('implementation:')) {
    const inline = value.startsWith('implementation:') ? value.slice('implementation:'.length) : '';
    const merged = [inline, ...boxes].filter(Boolean).join(',');
    const list = parseBoxList(merged, value);
    return { kind: 'box', boxes: list, implementation: true, label: `box:${list.join(',')}` };
  }
  throw new Error(
    `Unknown layer "${value}" (expected one of: product, personas, architecture, box:<name>[,<name>], implementation:<name>[,<name>]).`,
  );
}

// ---------------------------------------------------------------------------
// Repository introspection helpers
// ---------------------------------------------------------------------------

export function readTextIfExists(absPath) {
  try {
    return fs.readFileSync(absPath, 'utf8');
  } catch {
    return null;
  }
}

/** Locate a box (slice or library) by bare name. */
export function resolveBox(repoRoot, name) {
  const sliceDir = path.join(repoRoot, 'aquila-slices', name);
  const libDir = path.join(repoRoot, 'aquila-libraries', name);
  const candidates = [
    { kind: 'slice', dir: sliceDir, prefix: 'aquila-slice-' },
    { kind: 'library', dir: libDir, prefix: 'aquila-library-' },
  ];
  for (const c of candidates) {
    if (!fs.existsSync(c.dir) || !fs.statSync(c.dir).isDirectory()) continue;
    const primary = path.join(c.dir, `${c.prefix}${name}.md`);
    const plan = path.join(c.dir, `${c.prefix}${name}-plan.md`);
    const contractPath = fs.existsSync(primary) ? primary : fs.existsSync(plan) ? plan : null;
    const content = contractPath ? readTextIfExists(contractPath) : null;
    const frontmatter = content ? parseFrontmatter(content).frontmatter : {};
    return {
      name,
      kind: c.kind,
      exists: true,
      dir: c.dir,
      relDir: toPosix(path.relative(repoRoot, c.dir)),
      contractPath,
      frontmatter,
      hasActivePlan: fs.existsSync(plan),
    };
  }
  return { name, kind: null, exists: false, dir: null, relDir: null, contractPath: null, frontmatter: {}, hasActivePlan: false };
}

function normalizeList(val) {
  if (!Array.isArray(val)) return [];
  return val.map((v) => (v === null || v === undefined ? '' : String(v).trim())).filter(Boolean);
}

/** Public dependency barrels of a box: declared `libraries` + family `calls` targets. */
export function computeDependencyBarrels(repoRoot, boxInfos) {
  const ownNames = new Set(boxInfos.map((b) => b.name));
  const deps = [];
  const seen = new Set();
  const push = (kind, name) => {
    const key = `${kind}:${name}`;
    if (ownNames.has(name) || seen.has(key)) return;
    seen.add(key);
    const relDir = kind === 'library' ? `aquila-libraries/${name}` : `aquila-slices/${name}`;
    const absDir = path.join(repoRoot, relDir);
    let barrels = [];
    if (fs.existsSync(absDir) && fs.statSync(absDir).isDirectory()) {
      barrels = fs
        .readdirSync(absDir, { withFileTypes: true })
        .filter((d) => d.isFile() && /^index\.[a-z0-9]+$/i.test(d.name))
        .map((d) => `${relDir}/${d.name}`)
        .sort();
    }
    deps.push({ kind, name, relDir, barrels, declaredBarrel: `${relDir}/index.ts` });
  };
  for (const b of boxInfos) {
    for (const lib of normalizeList(b.frontmatter.libraries)) push('library', lib);
    const calls = Array.isArray(b.frontmatter.calls) ? b.frontmatter.calls : [];
    for (const c of calls) {
      const target = typeof c === 'string' ? c.trim() : c && typeof c === 'object' && c.slice ? String(c.slice).trim() : '';
      if (target) push('slice', target);
    }
  }
  return deps;
}

/**
 * Extract host glue paths from `aquila-rules.md` (`- **Host Glue Layer:** \`app/\` ...`).
 * Directories (`app/`) become `app/**`; files (`src/App.tsx`) stay exact.
 */
export function parseHostGlueGlobs(repoRoot) {
  const rules = readTextIfExists(path.join(repoRoot, 'aquila-rules.md'));
  if (!rules) return [];
  const line = rules.split(/\r?\n/).find((l) => /host glue layer/i.test(l) && l.includes('`'));
  if (!line) return [];
  const globs = [];
  const re = /`([^`]+)`/g;
  let m;
  while ((m = re.exec(line)) !== null) {
    const token = m[1].trim();
    if (!token || /\s/.test(token) || token.startsWith('<') || token.includes('*')) continue;
    if (!token.includes('/') && !token.includes('.')) continue;
    const clean = token.replace(/^\.\//, '');
    if (clean.startsWith('aquila-')) continue;
    globs.push(clean.endsWith('/') ? `${clean}**` : clean);
  }
  return Array.from(new Set(globs));
}

// ---------------------------------------------------------------------------
// Layer policy (reads / writes)
// ---------------------------------------------------------------------------

function queueRules({ canMessage = [], agentId = null }) {
  const rules = [];
  for (const target of canMessage) {
    if (!AGENT_ID_RE.test(target)) continue;
    rules.push({ glob: `${QUEUES_ROOT}/${target}/pending/*.md`, kinds: ['A', 'M'], why: `outbound message to "${target}"` });
  }
  if (agentId && AGENT_ID_RE.test(agentId)) {
    rules.push({ glob: `${QUEUES_ROOT}/${agentId}/pending/*.md`, kinds: ['D'], why: `claim from own "${agentId}" pending queue` });
    rules.push({ glob: `${QUEUES_ROOT}/${agentId}/in-progress/*.md`, kinds: ['A', 'M', 'D'], why: `own "${agentId}" in-progress lock` });
    rules.push({ glob: `${QUEUES_ROOT}/${agentId}/done/*.md`, kinds: ['A', 'M'], why: `own "${agentId}" done archive` });
  }
  return rules;
}

/**
 * Build the complete read/write policy for a parsed layer.
 * @param {string} repoRoot
 * @param {ReturnType<typeof parseLayer>} layer
 * @param {{ canMessage?: string[], agentId?: string|null, allowPurposeWrites?: boolean,
 *           interactive?: boolean, extraWrites?: string[] }} opts
 */
export function buildLayerPolicy(repoRoot, layer, opts = {}) {
  const { allowPurposeWrites = false, interactive = false, extraWrites = [] } = opts;
  const hostGlue = parseHostGlueGlobs(repoRoot);
  const writeRules = [];
  const readDeny = [];
  const readAllow = [];
  let boxInfos = [];
  let depBarrels = [];

  const addWrites = (globs, why) => {
    for (const g of globs) writeRules.push({ glob: g, kinds: ['A', 'M', 'D'], why });
  };

  switch (layer.kind) {
    case 'product':
      if (allowPurposeWrites) addWrites(['aquila-purposes.md'], 'product layer --allow-purpose-writes');
      readDeny.push(...BOX_TREES, ...hostGlue);
      break;
    case 'personas':
      addWrites(['aquila-personas/*.md'], 'personas layer persona authoring');
      readDeny.push(...BOX_TREES, ...hostGlue);
      break;
    case 'architecture':
      addWrites(['aquila-purposes.md'], 'architecture layer owns aquila-purposes.md');
      readDeny.push(...BOX_TREES);
      readAllow.push(...CONTRACT_READ_GLOBS, ...BARREL_READ_GLOBS);
      break;
    case 'box': {
      boxInfos = layer.boxes.map((n) => resolveBox(repoRoot, n));
      depBarrels = computeDependencyBarrels(repoRoot, boxInfos);
      for (const b of layer.boxes) {
        addWrites([`aquila-slices/${b}/**`, `aquila-libraries/${b}/**`], `target box "${b}"`);
      }
      addWrites(DEFAULT_MIGRATION_GLOBS, 'box layer migrations');
      if (layer.implementation) addWrites(hostGlue, 'implementation mode host glue');
      if (allowPurposeWrites) addWrites(['aquila-purposes.md'], 'atomic aquila-purposes.md graduation');
      readDeny.push(...BOX_TREES);
      readAllow.push(...CONTRACT_READ_GLOBS);
      for (const b of layer.boxes) readAllow.push(`aquila-slices/${b}/**`, `aquila-libraries/${b}/**`);
      for (const d of depBarrels) readAllow.push(`${d.relDir}/index.*`);
      break;
    }
    default:
      throw new Error(`Unsupported layer kind "${layer.kind}".`);
  }

  addWrites(extraWrites.filter(Boolean), 'explicit --allow glob');
  for (const r of queueRules(opts)) writeRules.push(r);

  const localProfileDenied = !interactive;

  function checkWrite(relPath, kind = 'M') {
    const p = toPosix(relPath);
    if (p === LOCAL_PROFILE_FILE) {
      return { allowed: false, reason: `${LOCAL_PROFILE_FILE} is a git-ignored human profile; agents never write it` };
    }
    for (const rule of writeRules) {
      if (globToRegExp(rule.glob).test(p) && rule.kinds.includes(kind)) {
        return { allowed: true, reason: `${rule.why} (${rule.glob})` };
      }
    }
    return { allowed: false, reason: `outside layer "${layer.label}" write scope` };
  }

  function checkRead(relPath) {
    const p = toPosix(relPath);
    if (p === LOCAL_PROFILE_FILE) {
      return localProfileDenied
        ? { allowed: false, reason: `${LOCAL_PROFILE_FILE} is only visible to interactive sessions (headless immunity)` }
        : { allowed: true, reason: 'interactive session' };
    }
    const denied = matchesAny(p, readDeny);
    if (!denied) return { allowed: true, reason: 'not blindfolded' };
    const allowedBy = matchesAny(p, readAllow);
    if (allowedBy) return { allowed: true, reason: `allowed by ${allowedBy}` };
    return { allowed: false, reason: `layer "${layer.label}" is blindfolded from ${denied}` };
  }

  return {
    layer,
    hostGlue,
    writeRules,
    readDeny,
    readAllow,
    boxInfos,
    depBarrels,
    checkWrite,
    checkRead,
  };
}
