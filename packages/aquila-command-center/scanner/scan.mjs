/**
 * Aquila 0.7.20261228 Zero-Dependency Repository Scanner & Governance Linter
 *
 * Pure Node ESM module with zero external dependencies so it can run standalone
 * in CI, inside Vite dev middleware, or via the CLI generator.
 *
 * Scans Aquila Core contracts (purposes, use cases, optional personas, slices,
 * capabilities, libraries) and—only when present—the optional Aquila Flow
 * (`agentic-development/aquila-flow.md` + `agentic-development/queues/`).
 * Core-Only repositories (no `agentic-development/`) report zero Flow diagnostics.
 */

import fs from 'node:fs';
import path from 'node:path';

export const AQUILA_VERSION = '0.7.20261228';
export const POLICY_PRESETS = ['fully-automated', 'migration-gated', 'plan-gated', 'locked'];
export const FLOW_MESSAGE_TYPES = ['proposal', 'bug-report', 'question', 'work-order', 'hitl-escalation'];
export const FLOW_AUDIENCES = ['product', 'tech', 'any'];
export const FLOW_HITL_REASONS = [
  'max-turns-exceeded',
  'policy-locked',
  'policy-migration-gated',
  'policy-plan-gated',
  'destructive-db-change',
  'needs-clarification',
];
export const FLOW_PRESETS = ['solo-tech', 'solo-business', 'enterprise', 'custom'];
export const FLOW_TRIGGERS = ['interactive', 'cron', 'interactive-or-cron', 'manual'];
const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AGENT_ID_RE = /^[a-z][a-z0-9-]*$/;
const BOX_NAME_RE = /^[a-z][a-z0-9_]*$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/;
const QUEUE_ID_RE = /^\d{4}-\d{2}-\d{2}-\d{2}-[a-z0-9][a-z0-9-]*$/;

function stripInlineComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && inDouble) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && line[i + 1] === "'") {
        i++;
        continue;
      }
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === '#' && !inSingle && !inDouble) {
      if (i === 0 || /\s/.test(line[i - 1])) {
        return line.slice(0, i).trimEnd();
      }
    }
  }
  return line.trimEnd();
}

function splitTopLevel(str, delimiter = ',') {
  const parts = [];
  let current = '';
  let depthSquare = 0;
  let depthCurly = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && inDouble) {
      current += ch + (str[i + 1] ?? '');
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && str[i + 1] === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      current += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '[') depthSquare++;
      else if (ch === ']') depthSquare = Math.max(0, depthSquare - 1);
      else if (ch === '{') depthCurly++;
      else if (ch === '}') depthCurly = Math.max(0, depthCurly - 1);
      else if (ch === delimiter && depthSquare === 0 && depthCurly === 0) {
        parts.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim().length > 0) parts.push(current.trim());
  return parts;
}

function findUnquotedColon(str) {
  let inSingle = false;
  let inDouble = false;
  let depthSquare = 0;
  let depthCurly = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && inDouble) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && str[i + 1] === "'") {
        i++;
        continue;
      }
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '[') depthSquare++;
      else if (ch === ']') depthSquare = Math.max(0, depthSquare - 1);
      else if (ch === '{') depthCurly++;
      else if (ch === '}') depthCurly = Math.max(0, depthCurly - 1);
      else if (ch === ':' && depthSquare === 0 && depthCurly === 0) {
        if (i === str.length - 1 || /\s/.test(str[i + 1])) return i;
      }
    }
  }
  return -1;
}

function unquoteDouble(raw) {
  const inner = raw.slice(1, -1);
  return inner.replace(/\\(["\\ntr0]|u[0-9a-fA-F]{4})/g, (_, esc) => {
    if (esc === '"') return '"';
    if (esc === '\\') return '\\';
    if (esc === 'n') return '\n';
    if (esc === 't') return '\t';
    if (esc === 'r') return '\r';
    if (esc === '0') return '\0';
    if (esc.startsWith('u')) return String.fromCharCode(parseInt(esc.slice(1), 16));
    return esc;
  });
}

function parseFlowValue(raw) {
  const val = raw.trim();
  if (val === '' || val === 'null' || val === 'Null' || val === 'NULL' || val === '~') return null;
  if (val === 'true' || val === 'True' || val === 'TRUE') return true;
  if (val === 'false' || val === 'False' || val === 'FALSE') return false;
  if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) return unquoteDouble(val);
  if (val.startsWith("'") && val.endsWith("'") && val.length >= 2) {
    return val.slice(1, -1).replace(/''/g, "'");
  }
  if (val.startsWith('[') && val.endsWith(']')) {
    const inner = val.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ',').map((item) => parseFlowValue(item));
  }
  if (val.startsWith('{') && val.endsWith('}')) {
    const inner = val.slice(1, -1).trim();
    const obj = {};
    if (!inner) return obj;
    for (const pair of splitTopLevel(inner, ',')) {
      const colonIdx = findUnquotedColon(pair);
      if (colonIdx !== -1) {
        const k = parseFlowValue(pair.slice(0, colonIdx).trim());
        const v = parseFlowValue(pair.slice(colonIdx + 1).trim());
        obj[String(k)] = v;
      }
    }
    return obj;
  }
  if (/^-?\d+(\.\d+)?$/.test(val)) return Number(val);
  return val;
}

export function parseYaml(yamlText) {
  const rawLines = yamlText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const lines = rawLines.map((raw) => {
    const indent = (raw.match(/^[ ]*/) ?? [''])[0].length;
    const text = stripInlineComment(raw.slice(indent));
    return { raw, indent, text };
  });

  let idx = 0;
  function skipEmpty() {
    while (idx < lines.length && lines[idx].text === '') idx++;
  }

  function parseBlockScalar(header, parentIndent) {
    const folded = header.startsWith('>');
    const chomp = header.includes('-') ? 'strip' : header.includes('+') ? 'keep' : 'clip';
    idx++;
    const collected = [];
    let blockIndent = null;
    while (idx < lines.length) {
      const line = lines[idx];
      if (line.raw.trim() === '') {
        collected.push('');
        idx++;
        continue;
      }
      const lineIndent = (line.raw.match(/^[ ]*/) ?? [''])[0].length;
      if (lineIndent <= parentIndent) break;
      if (blockIndent === null) blockIndent = lineIndent;
      collected.push(line.raw.slice(Math.min(blockIndent, lineIndent)));
      idx++;
    }
    let trailingBlanks = 0;
    while (collected.length > 0 && collected[collected.length - 1] === '') {
      collected.pop();
      trailingBlanks++;
    }
    let result;
    if (!folded) {
      result = collected.join('\n');
    } else {
      const paragraphs = [];
      let buf = [];
      for (const l of collected) {
        if (l === '') {
          if (buf.length > 0) {
            paragraphs.push(buf.join(' '));
            buf = [];
          }
          paragraphs.push('');
        } else {
          buf.push(l);
        }
      }
      if (buf.length > 0) paragraphs.push(buf.join(' '));
      result = paragraphs.join('\n').replace(/\n\n+/g, (m) => m.slice(0, m.length - 1) || '\n');
    }
    if (chomp === 'keep') result += '\n'.repeat(1 + trailingBlanks);
    else if (chomp === 'clip' && collected.length > 0) result += '\n';
    return result;
  }

  function parseNode(minIndent) {
    skipEmpty();
    if (idx >= lines.length || lines[idx].indent < minIndent) return null;
    const line = lines[idx];
    if (line.text === '-' || line.text.startsWith('- ')) return parseSequence(line.indent);
    if (findUnquotedColon(line.text) !== -1) return parseMapping(line.indent);
    idx++;
    return parseFlowValue(line.text);
  }

  function parseSequence(seqIndent) {
    const arr = [];
    while (true) {
      skipEmpty();
      if (idx >= lines.length) break;
      const line = lines[idx];
      if (line.indent !== seqIndent) break;
      if (!(line.text === '-' || line.text.startsWith('- '))) break;
      const rest = line.text.slice(1).trimStart();
      if (rest === '') {
        idx++;
        arr.push(parseNode(seqIndent + 1));
        continue;
      }
      if (/^[|>][+-]?$/.test(rest)) {
        arr.push(parseBlockScalar(rest, seqIndent));
        continue;
      }
      const colonIdx = findUnquotedColon(rest);
      if (colonIdx !== -1 && !rest.startsWith('{') && !rest.startsWith('[')) {
        const obj = {};
        const key = String(parseFlowValue(rest.slice(0, colonIdx).trim()));
        const valRaw = rest.slice(colonIdx + 1).trim();
        const itemContentIndent = line.indent + (line.text.length - rest.length);
        if (valRaw === '') {
          idx++;
          skipEmpty();
          if (idx < lines.length && lines[idx].indent >= itemContentIndent) {
            if (
              lines[idx].indent > itemContentIndent ||
              lines[idx].text.startsWith('- ') ||
              lines[idx].text === '-'
            ) {
              obj[key] = parseNode(lines[idx].indent);
            } else {
              obj[key] = null;
            }
          } else {
            obj[key] = null;
          }
        } else if (/^[|>][+-]?$/.test(valRaw)) {
          obj[key] = parseBlockScalar(valRaw, itemContentIndent);
        } else {
          idx++;
          obj[key] = parseFlowValue(valRaw);
        }
        skipEmpty();
        if (
          idx < lines.length &&
          lines[idx].indent === itemContentIndent &&
          findUnquotedColon(lines[idx].text) !== -1
        ) {
          Object.assign(obj, parseMapping(itemContentIndent));
        }
        arr.push(obj);
      } else {
        idx++;
        arr.push(parseFlowValue(rest));
      }
    }
    return arr;
  }

  function parseMapping(mapIndent) {
    const obj = {};
    while (true) {
      skipEmpty();
      if (idx >= lines.length) break;
      const line = lines[idx];
      if (line.indent !== mapIndent) break;
      if (line.text === '-' || line.text.startsWith('- ')) break;
      const colonIdx = findUnquotedColon(line.text);
      if (colonIdx === -1) break;
      const key = String(parseFlowValue(line.text.slice(0, colonIdx).trim()));
      const valRaw = line.text.slice(colonIdx + 1).trim();
      if (valRaw === '') {
        idx++;
        skipEmpty();
        if (idx < lines.length) {
          const next = lines[idx];
          if (next.indent > mapIndent) obj[key] = parseNode(next.indent);
          else if (next.indent === mapIndent && (next.text === '-' || next.text.startsWith('- '))) {
            obj[key] = parseSequence(next.indent);
          } else obj[key] = null;
        } else obj[key] = null;
      } else if (/^[|>][+-]?$/.test(valRaw)) {
        obj[key] = parseBlockScalar(valRaw, mapIndent);
      } else {
        idx++;
        obj[key] = parseFlowValue(valRaw);
      }
    }
    return obj;
  }

  skipEmpty();
  if (idx >= lines.length) return {};
  const parsed = parseNode(lines[idx].indent);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function parseMarkdownFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let frontmatter = {};
  let hasFrontmatter = false;
  let body = raw;
  const fmMatch = raw.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (fmMatch) {
    hasFrontmatter = true;
    frontmatter = parseYaml(fmMatch[1]);
    body = raw.slice(fmMatch[0].length);
  }
  const sections = {};
  let currentHeading = '__preamble__';
  let buffer = [];
  let inFence = false;
  let fenceChar = '';
  for (const line of body.split('\n')) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const ch = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = ch;
      } else if (ch === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
    }
    if (!inFence) {
      const h2Match = line.match(/^##\s+(.+?)\s*$/);
      if (h2Match) {
        sections[currentHeading] = buffer.join('\n').trim();
        currentHeading = h2Match[1].trim();
        buffer = [];
        continue;
      }
    }
    buffer.push(line);
  }
  sections[currentHeading] = buffer.join('\n').trim();
  return { raw, hasFrontmatter, frontmatter, body: body.trim(), sections };
}

function stripHtmlCommentsOutsideFences(md) {
  if (!md) return '';
  const parts = md.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  return parts
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/<!--[\s\S]*?-->/g, '')))
    .join('')
    .trim();
}

const UPPER_ACRONYMS = new Set([
  'api',
  'db',
  'ui',
  'ux',
  'sso',
  'rbac',
  'abac',
  'ai',
  'ml',
  'po',
  'pos',
  'id',
  'ids',
  'jwt',
  'oidc',
  'saml',
  'scim',
  'mfa',
  'sms',
  'pdf',
  'csv',
  'sql',
  'url',
  'http',
  'sdk',
  'cli',
  'sla',
  'kpi',
  'erp',
  'crm',
  'psp',
  'sku',
  'vat',
  'kyc',
]);

function slugToTitle(slug) {
  return String(slug || '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => {
      const lower = w.toLowerCase();
      if (UPPER_ACRONYMS.has(lower)) return lower.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function normalizeStringArray(val) {
  if (!Array.isArray(val)) return [];
  return val
    .map((v) => (v === null || v === undefined ? '' : String(v).trim()))
    .filter(Boolean);
}

function normalizeCalls(val) {
  if (!Array.isArray(val)) return [];
  const result = [];
  for (const entry of val) {
    if (!entry) continue;
    if (typeof entry === 'string') {
      const trimmed = entry.trim();
      if (trimmed) result.push({ slice: trimmed, symbols: [] });
    } else if (typeof entry === 'object' && 'slice' in entry && entry.slice) {
      result.push({
        slice: String(entry.slice).trim(),
        symbols: normalizeStringArray(entry.symbols),
      });
    }
  }
  return result;
}

function normalizePolicy(val) {
  if (!val || typeof val !== 'object' || Array.isArray(val)) {
    return { preset: 'fully-automated', instructions: [] };
  }
  const rawPreset = val.preset ? String(val.preset).trim() : 'fully-automated';
  return { preset: rawPreset, instructions: normalizeStringArray(val.instructions) };
}

function extractRoutesFromMarkdown(md) {
  if (!md) return [];
  const routes = new Set();
  const regex = /`(\/[a-zA-Z0-9_:/*-]+)`/g;
  let m;
  while ((m = regex.exec(md)) !== null) {
    const candidate = m[1];
    if (!candidate.startsWith('/api/') && !candidate.startsWith('//') && candidate.length <= 48) {
      routes.add(candidate);
    }
  }
  return Array.from(routes);
}

function parseDatabaseTables(rawMd, dbPrefix) {
  const md = stripHtmlCommentsOutsideFences(rawMd);
  if (!md || /^none\b/i.test(md.trim())) return [];
  const tables = [];
  const seen = new Set();

  function register(name, columns) {
    const clean = String(name || '').replace(/[`"\[\]]/g, '').trim();
    if (!clean || seen.has(clean.toLowerCase())) return;
    seen.add(clean.toLowerCase());
    tables.push({
      name: clean,
      prefixMatch: dbPrefix ? clean.startsWith(dbPrefix) : true,
      columns,
    });
  }

  const lines = md.split('\n');
  let cur = null;
  const blocks = [];
  let inFence = false;
  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) inFence = !inFence;
    if (!inFence) {
      const h = line.match(/^#{3,4}\s+(.+?)\s*$/);
      if (h) {
        if (cur) blocks.push(cur);
        cur = { heading: h[1].trim(), lines: [] };
        continue;
      }
    }
    if (cur) cur.lines.push(line);
  }
  if (cur) blocks.push(cur);

  for (const blk of blocks) {
    const m = blk.heading.match(/`([a-zA-Z0-9_.-]+)`/) || blk.heading.match(/^([a-zA-Z0-9_.-]+)/);
    const tableName = m ? m[1] : blk.heading;
    const cols = [];
    for (const rawLine of blk.lines) {
      const l = rawLine.trim();
      const bm = l.match(/^[-*]\s+`([^`]+)`\s*(?:\(([^)]+)\))?\s*(?:[:—–-]\s*(.*))?$/);
      if (bm) {
        cols.push({ name: bm[1].trim(), type: (bm[2] || '').trim(), description: (bm[3] || '').trim() });
      }
    }
    if (cols.length > 0) register(tableName, cols);
  }

  const sqlRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:[a-zA-Z0-9_"`]+\.)?([a-zA-Z0-9_"`]+)\s*\(([\s\S]*?)\)\s*;/gi;
  let sm;
  while ((sm = sqlRegex.exec(md)) !== null) {
    const tName = sm[1].replace(/["`]/g, '');
    const cols = [];
    for (const rawLine of sm[2].split('\n')) {
      const def = rawLine.split('--')[0].trim().replace(/,\s*$/, '');
      if (!def || /^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT|INDEX|KEY)\b/i.test(def)) continue;
      const cm = def.match(/^["`]?([a-zA-Z0-9_]+)["`]?\s+([a-zA-Z0-9_]+(?:\s*\([^)]+\))?)/);
      if (cm) cols.push({ name: cm[1], type: cm[2], description: '' });
    }
    if (cols.length > 0) register(tName, cols);
  }
  return tables;
}

function discoverHostGlue(repoRoot, knownSliceNames) {
  const candidates = [];
  const topEntries = fs.existsSync(repoRoot) ? fs.readdirSync(repoRoot, { withFileTypes: true }) : [];
  const directApp = path.join(repoRoot, 'src', 'App.tsx');
  if (fs.existsSync(directApp)) candidates.push(directApp);

  for (const e of topEntries) {
    if (!e.isDirectory() || e.name.startsWith('.') || e.name === 'node_modules' || e.name.startsWith('aquila-')) {
      continue;
    }
    const sitesDir = path.join(repoRoot, e.name, 'sites');
    if (fs.existsSync(sitesDir)) {
      for (const site of fs.readdirSync(sitesDir, { withFileTypes: true })) {
        if (!site.isDirectory()) continue;
        const appTsx = path.join(sitesDir, site.name, 'src', 'App.tsx');
        if (fs.existsSync(appTsx)) candidates.push(appTsx);
      }
    }
  }

  if (candidates.length === 0) return null;

  const appPath = candidates[0];
  const raw = fs.readFileSync(appPath, 'utf8');
  const routes = new Set();
  const routeRegex = /path\s*=\s*["']([^"']+)["']/g;
  let rm;
  while ((rm = routeRegex.exec(raw)) !== null) {
    if (rm[1] !== '*') routes.add(rm[1]);
  }

  const mountedSlices = new Set();
  const sliceImportRegex = /from\s+['"]@slices\/([a-zA-Z0-9_-]+)['"]/g;
  let sm;
  while ((sm = sliceImportRegex.exec(raw)) !== null) {
    if (knownSliceNames.has(sm[1])) mountedSlices.add(sm[1]);
  }

  return {
    appFilePath: path.relative(repoRoot, appPath).replace(/\\/g, '/'),
    routes: Array.from(routes),
    mountedSlices: Array.from(mountedSlices),
  };
}

export function scanRepository(targetPath) {
  const repoRoot = path.resolve(targetPath || process.cwd());
  const slicesDir = path.join(repoRoot, 'aquila-slices');
  const librariesDir = path.join(repoRoot, 'aquila-libraries');
  const purposesFile = path.join(repoRoot, 'aquila-purposes.md');
  const legacyIntentionsFile = path.join(repoRoot, 'aquila-intentions.md');
  const rulesFile = path.join(repoRoot, 'aquila-rules.md');

  const diagnostics = [];
  const pushDiag = (severity, code, entity, message) => {
    diagnostics.push({ severity, code, entity, message });
  };

  let stackSummary = '';
  if (fs.existsSync(rulesFile)) {
    const rulesParsed = parseMarkdownFile(rulesFile);
    stackSummary = stripHtmlCommentsOutsideFences(rulesParsed.sections['1. Project Stack Adapter'] || '');
  }

  const catalogPurposes = new Map();
  const catalogUseCases = new Map();
  const seenProductIds = new Map(); // id -> 'purpose' | 'use_case'
  let hasPurposesCatalog = false;
  let purposesVision = '';
  let defaultOwnCapabilities = false;
  let declaredActors = [];
  let hasDeclaredActors = false;
  const discoveredActorsSet = new Set();

  const activeCatalogPath = fs.existsSync(purposesFile)
    ? purposesFile
    : fs.existsSync(legacyIntentionsFile)
      ? legacyIntentionsFile
      : null;

  if (activeCatalogPath) {
    hasPurposesCatalog = true;
    const isLegacyFile = activeCatalogPath === legacyIntentionsFile;
    if (isLegacyFile) {
      pushDiag(
        'warning',
        'LEGACY_INTENTIONS_CATALOG',
        'aquila-intentions.md',
        'aquila-intentions.md is deprecated; rename to aquila-purposes.md with top-level "purposes:".',
      );
    }
    const parsed = parseMarkdownFile(activeCatalogPath);
    purposesVision = stripHtmlCommentsOutsideFences(parsed.sections['Vision & Notes'] || parsed.body);
    if (typeof parsed.frontmatter.default_own_capabilities === 'boolean') {
      defaultOwnCapabilities = parsed.frontmatter.default_own_capabilities;
    }
    if (Array.isArray(parsed.frontmatter.actors)) {
      declaredActors = normalizeStringArray(parsed.frontmatter.actors);
      hasDeclaredActors = declaredActors.length > 0;
      for (const a of declaredActors) discoveredActorsSet.add(a);
    }
    const declaredActorsSet = new Set(declaredActors);

    const rawRootList = Array.isArray(parsed.frontmatter.purposes)
      ? parsed.frontmatter.purposes
      : Array.isArray(parsed.frontmatter.intentions)
        ? parsed.frontmatter.intentions
        : [];

    const visitPurposeNodes = (nodes, parentId, ancestors, codePrefix) => {
      let localIdx = 0;
      for (const item of nodes) {
        if (!item || typeof item !== 'object' || !item.id) continue;
        localIdx++;
        const id = String(item.id).trim();
        if (!id) continue;
        const code = codePrefix ? `${codePrefix}.${localIdx}` : `P-${localIdx}`;

        if (seenProductIds.has(id)) {
          pushDiag(
            'error',
            'DUPLICATE_PURPOSE_ID',
            `purpose:${id}`,
            `Duplicate id "${id}" (already declared as ${seenProductIds.get(id)}) in ${path.basename(activeCatalogPath)}.`,
          );
          continue;
        }
        seenProductIds.set(id, 'purpose');

        const title = item.title ? String(item.title).trim() : slugToTitle(id);
        const summary = item.summary ? String(item.summary).trim() : '';
        if (summary.length > 300) {
          pushDiag(
            'warning',
            'SUMMARY_TOO_LONG',
            `purpose:${id}`,
            `Summary exceeds 300 chars (${summary.length}).`,
          );
        }

        const rawChildren = Array.isArray(item.children) ? item.children : [];
        const validChildNodes = rawChildren.filter((ch) => ch && typeof ch === 'object' && ch.id);
        const hasChildren = validChildNodes.length > 0;

        const rawUseCases = Array.isArray(item.use_cases) ? item.use_cases : [];
        const validUseCaseNodes = rawUseCases.filter((uc) => uc && typeof uc === 'object' && uc.id);
        const parsedUseCases = [];

        let ucLocalIdx = 0;
        for (const ucItem of validUseCaseNodes) {
          const ucId = String(ucItem.id).trim();
          if (!ucId) continue;
          ucLocalIdx++;
          if (seenProductIds.has(ucId)) {
            pushDiag(
              'error',
              'DUPLICATE_USE_CASE_ID',
              `use_case:${ucId}`,
              `Duplicate id "${ucId}" (already declared as ${seenProductIds.get(ucId)}) in ${path.basename(activeCatalogPath)}.`,
            );
            continue;
          }
          seenProductIds.set(ucId, 'use_case');

          const ucTitle = ucItem.title ? String(ucItem.title).trim() : slugToTitle(ucId);
          const ucSummary = ucItem.summary ? String(ucItem.summary).trim() : '';
          if (ucSummary.length > 300) {
            pushDiag(
              'warning',
              'SUMMARY_TOO_LONG',
              `use_case:${ucId}`,
              `Summary exceeds 300 chars (${ucSummary.length}).`,
            );
          }

          const rawActor =
            ucItem.actor !== undefined && ucItem.actor !== null && String(ucItem.actor).trim() !== ''
              ? String(ucItem.actor).trim()
              : null;

          if (rawActor) {
            if (hasDeclaredActors && !declaredActorsSet.has(rawActor)) {
              pushDiag(
                'error',
                'UNKNOWN_USE_CASE_ACTOR',
                `use_case:${ucId}`,
                `Actor "${rawActor}" is not listed in top-level "actors" ([${declaredActors.join(', ')}]) in ${path.basename(activeCatalogPath)}.`,
              );
            }
            discoveredActorsSet.add(rawActor);
          }

          const acceptance = normalizeStringArray(ucItem.acceptance);
          const ucEntry = {
            id: ucId,
            code: `${code}-UC${ucLocalIdx}`,
            purposeId: id,
            title: ucTitle,
            summary: ucSummary,
            actor: rawActor,
            acceptance,
            enablingCapabilities: [],
            enablingSliceNames: [],
            personas: [],
          };
          parsedUseCases.push(ucEntry);
          catalogUseCases.set(ucId, ucEntry);
        }

        const hasUseCases = parsedUseCases.length > 0;

        // Unified `own_capabilities` single-gate rule (preserved from `0.6`):
        // - Explicit `own_capabilities: true | false` always governs.
        // - Purposes with `children` or `use_cases` default to `defaultOwnCapabilities` (`false`).
        // - Bare leaf Purposes (no `children` and no `use_cases`) default to `true`.
        let ownCapabilities;
        if (typeof item.own_capabilities === 'boolean') {
          ownCapabilities = item.own_capabilities;
        } else if (hasChildren || hasUseCases) {
          ownCapabilities = defaultOwnCapabilities;
        } else {
          ownCapabilities = true;
        }

        const entry = {
          id,
          code,
          title,
          summary,
          parent: parentId,
          children: [],
          depth: ancestors.length,
          ancestors,
          own_capabilities: ownCapabilities,
          source: 'catalog',
          useCases: parsedUseCases,
        };
        catalogPurposes.set(id, entry);

        if (hasChildren) {
          const childAncestors = [...ancestors, id];
          const beforeKeys = new Set(catalogPurposes.keys());
          visitPurposeNodes(validChildNodes, id, childAncestors, code);
          for (const chNode of validChildNodes) {
            const cid = String(chNode.id).trim();
            if (cid && !beforeKeys.has(cid) && catalogPurposes.get(cid)?.parent === id) {
              entry.children.push(cid);
            }
          }
        }
      }
    };

    visitPurposeNodes(rawRootList, null, [], '');
  }

  const libraries = [];
  if (fs.existsSync(librariesDir)) {
    for (const entry of fs
      .readdirSync(librariesDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const libName = entry.name;
      const libDir = path.join(librariesDir, libName);
      const primaryMd = path.join(libDir, `aquila-library-${libName}.md`);
      const planMd = path.join(libDir, `aquila-library-${libName}-plan.md`);
      if (!fs.existsSync(primaryMd) && !fs.existsSync(planMd)) continue;
      const mdPath = fs.existsSync(primaryMd) ? primaryMd : planMd;
      const parsed = parseMarkdownFile(mdPath);
      const fm = parsed.frontmatter;
      const libObj = {
        library: fm.library ? String(fm.library).trim() : libName,
        folder: libName,
        filePath: path.relative(repoRoot, mdPath).replace(/\\/g, '/'),
        summary: fm.summary ? String(fm.summary).trim() : '',
        scope: fm.scope ? String(fm.scope).trim() : 'universal',
        libraries: normalizeStringArray(fm.libraries),
        exports: normalizeStringArray(fm.exports),
        policy: normalizePolicy(fm.policy),
        activePlan: fs.existsSync(planMd),
        purpose: stripHtmlCommentsOutsideFences(parsed.sections['Purpose'] || ''),
        api: stripHtmlCommentsOutsideFences(parsed.sections['Exposed API & Usage'] || ''),
        nfr: stripHtmlCommentsOutsideFences(parsed.sections['Non-Functional Requirements'] || ''),
      };
      for (const reqH of ['Purpose', 'Exposed API & Usage', 'Non-Functional Requirements']) {
        if (!(reqH in parsed.sections)) {
          pushDiag('warning', 'MISSING_HEADING', `library:${libObj.library}`, `Missing mandatory H2 heading "## ${reqH}".`);
        }
      }
      if (libObj.summary.length > 300) {
        pushDiag('warning', 'SUMMARY_TOO_LONG', `library:${libObj.library}`, `Summary exceeds 300 chars (${libObj.summary.length}).`);
      }
      libraries.push(libObj);
    }
  }

  const slices = [];
  const sliceMap = new Map();
  if (fs.existsSync(slicesDir)) {
    for (const entry of fs
      .readdirSync(slicesDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const folderName = entry.name;
      const sliceDir = path.join(slicesDir, folderName);
      const primaryMd = path.join(sliceDir, `aquila-slice-${folderName}.md`);
      const planMd = path.join(sliceDir, `aquila-slice-${folderName}-plan.md`);
      if (!fs.existsSync(primaryMd) && !fs.existsSync(planMd)) continue;
      const mdPath = fs.existsSync(primaryMd) ? primaryMd : planMd;
      const parsed = parseMarkdownFile(mdPath);
      const fm = parsed.frontmatter;
      const sliceName = fm.slice ? String(fm.slice).trim() : folderName;
      const rawDbPrefix = fm.db_prefix === undefined ? null : fm.db_prefix;
      const dbPrefix =
        rawDbPrefix === null || rawDbPrefix === '' || rawDbPrefix === 'null' ? null : String(rawDbPrefix).trim();
      const rawParent = fm.parent === undefined ? null : fm.parent;
      const parent =
        rawParent === null || rawParent === '' || rawParent === 'null' ? null : String(rawParent).trim();
      const policy = normalizePolicy(fm.policy);

      const capabilities = [];
      const capDir = path.join(sliceDir, 'capabilities');
      if (fs.existsSync(capDir)) {
        const capFiles = fs.readdirSync(capDir).filter((f) => f.endsWith('.md')).sort();
        const promotedCaps = new Set(capFiles.filter((f) => !f.endsWith('-plan.md')));
        for (const capFile of capFiles) {
          if (capFile.endsWith('-plan.md') && promotedCaps.has(capFile.replace(/-plan\.md$/, '.md'))) continue;
          const capPath = path.join(capDir, capFile);
          const cp = parseMarkdownFile(capPath);
          const cfm = cp.frontmatter;
          const slug = cfm.capability ? String(cfm.capability).trim() : capFile.replace(/(-plan)?\.md$/, '');
          const flowAndPayloads = stripHtmlCommentsOutsideFences(cp.sections['Flow & Payloads'] || '');
          const rulesAndEdgeCases = stripHtmlCommentsOutsideFences(cp.sections['Rules & Edge Cases'] || '');
          const interfaceAndHostGlue = stripHtmlCommentsOutsideFences(cp.sections['Interface & Host Glue'] || '');
          const hasPurposesField = Array.isArray(cfm.purposes);
          const hasLegacyIntentionsField = !hasPurposesField && Array.isArray(cfm.intentions);
          if (hasLegacyIntentionsField) {
            pushDiag(
              'warning',
              'LEGACY_CAPABILITY_INTENTIONS',
              `capability:${sliceName}/${slug}`,
              'Capability uses deprecated frontmatter key "intentions"; rename to "purposes".',
            );
          }
          const rawPurposes = hasPurposesField ? cfm.purposes : cfm.intentions;
          const rawUseCases = Array.isArray(cfm.use_cases) ? cfm.use_cases : [];
          const cleanedCapBody = stripHtmlCommentsOutsideFences(cp.body)
            .replace(/^#\s+.+(?:\n+|$)/, '')
            .trim();
          const capObj = {
            capability: slug,
            title: cfm.title ? String(cfm.title).trim() : slugToTitle(slug),
            slice: cfm.slice ? String(cfm.slice).trim() : sliceName,
            summary: cfm.summary ? String(cfm.summary).trim() : '',
            purposes: normalizeStringArray(rawPurposes),
            useCases: normalizeStringArray(rawUseCases),
            resolvedPurposes: [],
            exports: normalizeStringArray(cfm.exports),
            calls: normalizeCalls(cfm.calls),
            isPlanOnly: capFile.endsWith('-plan.md'),
            filePath: path.relative(repoRoot, capPath).replace(/\\/g, '/'),
            routes: extractRoutesFromMarkdown(interfaceAndHostGlue),
            flowAndPayloads,
            rulesAndEdgeCases,
            interfaceAndHostGlue,
            body: cleanedCapBody,
            frontmatter: cfm,
          };
          for (const reqH of ['Flow & Payloads', 'Rules & Edge Cases', 'Interface & Host Glue']) {
            if (!(reqH in cp.sections)) {
              pushDiag('warning', 'MISSING_HEADING', `capability:${sliceName}/${slug}`, `Missing mandatory H2 heading "## ${reqH}".`);
            }
          }
          if (capObj.purposes.length === 0 && capObj.useCases.length === 0) {
            pushDiag(
              'error',
              'MISSING_PURPOSES',
              `capability:${sliceName}/${slug}`,
              'Capability must declare >= 1 product link in frontmatter "use_cases" and/or "purposes".',
            );
          }
          if (capObj.slice !== sliceName) {
            pushDiag('error', 'CAPABILITY_SLICE_MISMATCH', `capability:${sliceName}/${slug}`, `Frontmatter slice "${capObj.slice}" != "${sliceName}".`);
          }
          capabilities.push(capObj);
        }
      }

      const databaseMarkdown = stripHtmlCommentsOutsideFences(parsed.sections['Database'] || '');
      const domainMarkdown = stripHtmlCommentsOutsideFences(parsed.sections['Domain & Intent'] || '');
      const dbTables = parseDatabaseTables(databaseMarkdown, dbPrefix);
      const sliceRoutes = Array.from(
        new Set([
          ...extractRoutesFromMarkdown(domainMarkdown),
          ...capabilities.flatMap((c) => c.routes),
        ]),
      );

      const sliceObj = {
        slice: sliceName,
        title: fm.title ? String(fm.title).trim() : slugToTitle(sliceName),
        folder: folderName,
        filePath: path.relative(repoRoot, mdPath).replace(/\\/g, '/'),
        summary: fm.summary ? String(fm.summary).trim() : '',
        parent,
        children: normalizeStringArray(fm.children),
        calls: normalizeCalls(fm.calls),
        libraries: normalizeStringArray(fm.libraries),
        db_prefix: dbPrefix,
        policy,
        activePlan: fs.existsSync(planMd),
        isPlanOnly: !fs.existsSync(primaryMd) && fs.existsSync(planMd),
        exports: Array.from(new Set(capabilities.flatMap((c) => c.exports))),
        routes: sliceRoutes,
        capabilities,
        dbTables,
        domain: domainMarkdown,
        database: databaseMarkdown,
        nfr: stripHtmlCommentsOutsideFences(parsed.sections['Non-Functional Requirements'] || ''),
      };

      for (const reqH of ['Domain & Intent', 'Capabilities', 'Database', 'Non-Functional Requirements']) {
        if (!(reqH in parsed.sections)) {
          pushDiag('warning', 'MISSING_HEADING', `slice:${sliceName}`, `Missing mandatory H2 heading "## ${reqH}".`);
        }
      }
      if (!POLICY_PRESETS.includes(policy.preset)) {
        pushDiag('error', 'INVALID_POLICY_PRESET', `slice:${sliceName}`, `Invalid policy.preset "${policy.preset}".`);
      }
      if (dbPrefix !== null && !/^[a-z]{5}_$/.test(dbPrefix)) {
        pushDiag('error', 'INVALID_DB_PREFIX', `slice:${sliceName}`, `db_prefix "${dbPrefix}" must match ^[a-z]{5}_$.`);
      }
      for (const tbl of dbTables) {
        if (dbPrefix && !tbl.prefixMatch) {
          pushDiag('warning', 'TABLE_PREFIX_MISMATCH', `slice:${sliceName}`, `Table "${tbl.name}" does not start with "${dbPrefix}".`);
        }
      }
      slices.push(sliceObj);
      sliceMap.set(sliceName, sliceObj);
    }
  }

  const dbPrefixesSeen = new Map();
  for (const s of slices) {
    if (s.db_prefix) {
      if (dbPrefixesSeen.has(s.db_prefix)) {
        pushDiag('error', 'DUPLICATE_DB_PREFIX', `slice:${s.slice}`, `db_prefix "${s.db_prefix}" also used by "${dbPrefixesSeen.get(s.db_prefix)}".`);
      } else {
        dbPrefixesSeen.set(s.db_prefix, s.slice);
      }
    }
    if (s.parent !== null) {
      const p = sliceMap.get(s.parent);
      if (!p) pushDiag('error', 'MISSING_PARENT', `slice:${s.slice}`, `Parent "${s.parent}" does not exist.`);
      else if (!p.children.includes(s.slice)) {
        pushDiag('error', 'ASYMMETRIC_PARENT_CHILD', `slice:${s.slice}`, `Parent "${s.parent}" does not list "${s.slice}" in children.`);
      }
    }
    for (const ch of s.children) {
      const c = sliceMap.get(ch);
      if (!c) pushDiag('error', 'MISSING_CHILD', `slice:${s.slice}`, `Child "${ch}" does not exist.`);
      else if (c.parent !== s.slice) {
        pushDiag('error', 'ASYMMETRIC_PARENT_CHILD', `slice:${s.slice}`, `Child "${ch}" declares parent "${c.parent}".`);
      }
    }
    for (const call of s.calls) {
      const target = sliceMap.get(call.slice);
      if (call.slice === s.slice) {
        pushDiag('error', 'SELF_CALL', `slice:${s.slice}`, 'Slice cannot call itself.');
      } else if (!target) {
        pushDiag('error', 'MISSING_CALL_TARGET', `slice:${s.slice}`, `Calls unknown slice "${call.slice}".`);
      } else if (call.slice !== s.parent && !s.children.includes(call.slice) && target.parent !== s.parent) {
        pushDiag('error', 'COUSIN_CALL_VIOLATION', `slice:${s.slice}`, `Illegal cousin call to "${call.slice}".`);
      } else if (target.exports.length > 0) {
        const exp = new Set(target.exports);
        for (const sym of call.symbols) {
          if (!exp.has(sym)) {
            pushDiag('error', 'UNKNOWN_IMPORTED_SYMBOL', `slice:${s.slice}`, `Symbol "${sym}" is not exported by "${call.slice}".`);
          }
        }
      }
    }
  }

  const purposesMap = new Map();
  for (const [id, entry] of catalogPurposes.entries()) {
    purposesMap.set(id, {
      ...entry,
      totalUseCaseCount: entry.useCases.length,
      actors: [],
      directCapabilities: [],
      enablingCapabilities: [],
      enablingSliceNames: [],
    });
  }

  let derivedCount = Array.from(catalogPurposes.values()).filter((p) => p.parent === null).length;
  for (const s of slices) {
    for (const cap of s.capabilities) {
      const capRef = `${s.slice}/${cap.capability}`;
      const capPurposeSet = new Set(cap.purposes);
      const resolvedPurposeSet = new Set();
      const useCaseOwningPurposes = new Set();

      // 1. Validate & attach `use_cases` links (`Use Case (M) <-> (N) Capability`)
      for (const ucSlug of cap.useCases) {
        if (purposesMap.has(ucSlug)) {
          pushDiag(
            'error',
            'PURPOSE_REFERENCED_AS_USE_CASE',
            `capability:${capRef}`,
            `"${ucSlug}" is a Purpose in aquila-purposes.md, not a Use Case; reference one of its use_cases (or move it to "purposes" if own_capabilities is true).`,
          );
          continue;
        }
        const ucEntry = catalogUseCases.get(ucSlug);
        if (!ucEntry) {
          pushDiag(
            'error',
            'UNKNOWN_USE_CASE',
            `capability:${capRef}`,
            hasPurposesCatalog
              ? `Use case "${ucSlug}" is not declared under any purpose in aquila-purposes.md.`
              : `Capability declares use_case "${ucSlug}" without an aquila-purposes.md catalog.`,
          );
          continue;
        }
        if (!ucEntry.enablingCapabilities.includes(capRef)) {
          ucEntry.enablingCapabilities.push(capRef);
        }
        if (!ucEntry.enablingSliceNames.includes(s.slice)) {
          ucEntry.enablingSliceNames.push(s.slice);
        }
        resolvedPurposeSet.add(ucEntry.purposeId);
        useCaseOwningPurposes.add(ucEntry.purposeId);
      }

      // 2. Validate & attach `purposes` links (enforcing unified `own_capabilities` single-gate rule)
      for (const purposeSlug of cap.purposes) {
        if (catalogUseCases.has(purposeSlug)) {
          const uc = catalogUseCases.get(purposeSlug);
          pushDiag(
            'error',
            'USE_CASE_REFERENCED_AS_PURPOSE',
            `capability:${capRef}`,
            `"${purposeSlug}" is a Use Case under purpose "${uc.purposeId}", not a Purpose; list it under frontmatter "use_cases" instead of "purposes".`,
          );
          continue;
        }

        if (!purposesMap.has(purposeSlug)) {
          if (hasPurposesCatalog) {
            pushDiag(
              'warning',
              'UNCATALOGUED_PURPOSE',
              `capability:${capRef}`,
              `Purpose "${purposeSlug}" not in aquila-purposes.md.`,
            );
          }
          derivedCount++;
          purposesMap.set(purposeSlug, {
            id: purposeSlug,
            code: `P-${derivedCount}`,
            title: slugToTitle(purposeSlug),
            summary: 'Derived from capability frontmatter.',
            parent: null,
            children: [],
            depth: 0,
            ancestors: [],
            own_capabilities: true,
            source: 'derived',
            useCases: [],
            totalUseCaseCount: 0,
            actors: [],
            directCapabilities: [],
            enablingCapabilities: [],
            enablingSliceNames: [],
          });
        }

        const entry = purposesMap.get(purposeSlug);
        if (!entry.own_capabilities) {
          const reason =
            entry.useCases.length > 0
              ? `defines use_cases ([${entry.useCases.map((u) => u.id).join(', ')}]) and has own_capabilities: false; link capability via "use_cases" instead of "purposes"`
              : entry.children.length > 0
                ? 'has child purposes and own_capabilities: false; attach capabilities to its child purposes or use_cases'
                : 'sets own_capabilities: false; define use_cases (or child purposes) before attaching capabilities';
          pushDiag(
            'error',
            'DIRECT_CAPABILITY_ON_DISALLOWED_PURPOSE',
            `capability:${capRef}`,
            `Purpose "${purposeSlug}" ${reason} (or set own_capabilities: true).`,
          );
        } else if (useCaseOwningPurposes.has(purposeSlug)) {
          pushDiag(
            'warning',
            'REDUNDANT_ANCESTOR_PURPOSE',
            `capability:${capRef}`,
            `Capability already links to a use_case owned by purpose "${purposeSlug}"; owning purposes are inferred automatically.`,
          );
        }

        for (const anc of entry.ancestors) {
          if (capPurposeSet.has(anc)) {
            pushDiag(
              'warning',
              'REDUNDANT_ANCESTOR_PURPOSE',
              `capability:${capRef}`,
              `Capability lists both "${purposeSlug}" and its ancestor "${anc}"; ancestors roll up descendant capabilities automatically.`,
            );
          }
        }

        if (!entry.directCapabilities.includes(capRef)) {
          entry.directCapabilities.push(capRef);
        }
        resolvedPurposeSet.add(purposeSlug);
      }

      // Check if any ancestor of a linked `use_case`'s purpose was redundantly listed in `purposes`
      for (const ucPurposeId of useCaseOwningPurposes) {
        const ownerEntry = purposesMap.get(ucPurposeId);
        if (!ownerEntry) continue;
        for (const anc of ownerEntry.ancestors) {
          if (capPurposeSet.has(anc)) {
            pushDiag(
              'warning',
              'REDUNDANT_ANCESTOR_PURPOSE',
              `capability:${capRef}`,
              `Capability links to a use_case under "${ucPurposeId}" and also lists ancestor purpose "${anc}"; ancestors roll up automatically.`,
            );
          }
        }
      }

      cap.resolvedPurposes = Array.from(resolvedPurposeSet);
    }
  }

  const computeRollup = (purposeId, visiting = new Set()) => {
    const entry = purposesMap.get(purposeId);
    if (!entry) return { caps: [], useCaseCount: 0, actors: [] };
    if (visiting.has(purposeId)) {
      return {
        caps: entry.directCapabilities,
        useCaseCount: entry.useCases.length,
        actors: [],
      };
    }
    visiting.add(purposeId);

    const capSet = new Set(entry.directCapabilities);
    const actorSet = new Set();
    let totalUseCaseCount = entry.useCases.length;

    for (const uc of entry.useCases) {
      if (uc.actor) actorSet.add(uc.actor);
      for (const cr of uc.enablingCapabilities) {
        capSet.add(cr);
      }
    }

    for (const childId of entry.children) {
      const childRollup = computeRollup(childId, visiting);
      totalUseCaseCount += childRollup.useCaseCount;
      for (const cr of childRollup.caps) capSet.add(cr);
      for (const act of childRollup.actors) actorSet.add(act);
    }

    entry.enablingCapabilities = Array.from(capSet);
    entry.totalUseCaseCount = totalUseCaseCount;
    entry.actors = Array.from(actorSet);

    const sliceSet = new Set();
    for (const cr of entry.enablingCapabilities) {
      const [sl] = cr.split('/');
      if (sl) sliceSet.add(sl);
    }
    entry.enablingSliceNames = Array.from(sliceSet);
    visiting.delete(purposeId);
    return {
      caps: entry.enablingCapabilities,
      useCaseCount: entry.totalUseCaseCount,
      actors: entry.actors,
    };
  };

  for (const id of purposesMap.keys()) {
    const p = purposesMap.get(id);
    if (p.parent === null) computeRollup(id);
  }
  for (const id of purposesMap.keys()) {
    const p = purposesMap.get(id);
    if (p.enablingCapabilities.length === 0 && (p.directCapabilities.length > 0 || p.useCases.length > 0)) {
      computeRollup(id);
    }
  }

  const personas = scanPersonas({
    repoRoot,
    pushDiag,
    catalogUseCases,
    hasDeclaredActors,
    declaredActors,
    slices,
    libraries,
  });

  const flowScan = scanFlow({
    repoRoot,
    pushDiag,
    lockedBoxes: new Set([
      ...slices.filter((s) => s.policy.preset === 'locked').map((s) => s.slice),
      ...libraries.filter((l) => l.policy.preset === 'locked').map((l) => l.library),
    ]),
  });
  const queueItems = flowScan.items;

  const hostGlue = discoverHostGlue(repoRoot, new Set(slices.map((s) => s.slice)));
  const errors = diagnostics.filter((d) => d.severity === 'error').length;
  const warnings = diagnostics.filter((d) => d.severity === 'warning').length;

  return {
    meta: {
      aquilaVersion: AQUILA_VERSION,
      repoName: path.basename(repoRoot),
      scannedRoot: repoRoot,
      generatedAt: new Date().toISOString(),
      purposesVision,
      defaultOwnCapabilities,
      actors: Array.from(discoveredActorsSet),
      stackSummary,
      flowMode: flowScan.flow.mode,
      stats: {
        purposes: purposesMap.size,
        useCases: catalogUseCases.size,
        personas: personas.length,
        slices: slices.length,
        libraries: libraries.length,
        capabilities: slices.reduce((acc, s) => acc + s.capabilities.length, 0),
        dbTables: slices.reduce((acc, s) => acc + s.dbTables.length, 0),
        workOrders: queueItems.filter((q) => q.type === 'work-order').length,
        queueItems: queueItems.length,
        humanPending: queueItems.filter((q) => q.queue === 'human' && q.status === 'pending').length,
        errors,
        warnings,
      },
    },
    hostGlue,
    purposes: Array.from(purposesMap.values()),
    personas,
    slices,
    libraries,
    flow: flowScan.flow,
    queueItems,
    diagnostics,
  };
}

// ---------------------------------------------------------------------------
// Optional Personas (`aquila-personas/*.md`)
// ---------------------------------------------------------------------------

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scanPersonas({ repoRoot, pushDiag, catalogUseCases, hasDeclaredActors, declaredActors, slices, libraries }) {
  const dir = path.join(repoRoot, 'aquila-personas');
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  const declaredActorsSet = new Set(declaredActors);
  const technicalTokens = [
    ...slices.map((s) => s.slice),
    ...libraries.map((l) => l.library),
    ...slices.map((s) => s.db_prefix).filter(Boolean),
  ].filter((t) => t && t.length >= 4);
  const personas = [];
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md' && !/-template\.md$/i.test(f))
    .sort();
  for (const file of files) {
    const fp = path.join(dir, file);
    const parsed = parseMarkdownFile(fp);
    const fm = parsed.frontmatter;
    const slugFromFile = file.replace(/\.md$/i, '');
    const slug = fm.persona ? String(fm.persona).trim() : slugFromFile;
    const entity = `persona:${slug}`;
    if (!parsed.hasFrontmatter) {
      pushDiag('error', 'MISSING_PERSONA_FIELD', entity, 'Persona file must start with YAML frontmatter.');
    }
    for (const req of ['persona', 'title', 'summary']) {
      if (fm[req] === undefined || fm[req] === null || String(fm[req]).trim() === '') {
        pushDiag('error', 'MISSING_PERSONA_FIELD', entity, `Missing required frontmatter field "${req}".`);
      }
    }
    if (!KEBAB_RE.test(slug)) {
      pushDiag('error', 'INVALID_PERSONA_SLUG', entity, `persona "${slug}" must be a kebab-case slug.`);
    }
    if (slug !== slugFromFile) {
      pushDiag('error', 'PERSONA_SLUG_MISMATCH', entity, `persona "${slug}" must match filename "${file}".`);
    }
    const title = fm.title ? String(fm.title).trim() : slugToTitle(slug);
    const summary = fm.summary ? String(fm.summary).trim() : '';
    if (summary.length > 300) {
      pushDiag('warning', 'SUMMARY_TOO_LONG', entity, `Summary exceeds 300 chars (${summary.length}).`);
    }
    const actor = fm.actor !== undefined && fm.actor !== null && String(fm.actor).trim() !== '' ? String(fm.actor).trim() : null;
    if (actor && hasDeclaredActors && !declaredActorsSet.has(actor)) {
      pushDiag(
        'error',
        'UNKNOWN_PERSONA_ACTOR',
        entity,
        `Actor "${actor}" is not listed in aquila-purposes.md top-level "actors" ([${declaredActors.join(', ')}]).`,
      );
    }
    const hasFocusField = Array.isArray(fm.focus_use_cases);
    const focusUseCases = normalizeStringArray(fm.focus_use_cases);
    if (fm.focus_use_cases !== undefined && fm.focus_use_cases !== null && !hasFocusField) {
      pushDiag('error', 'INVALID_PERSONA_FOCUS', entity, '"focus_use_cases" must be a list of use case slugs.');
    }
    for (const uc of focusUseCases) {
      if (!catalogUseCases.has(uc)) {
        pushDiag('error', 'UNKNOWN_PERSONA_USE_CASE', entity, `focus_use_cases entry "${uc}" is not a Use Case in aquila-purposes.md.`);
      }
    }
    for (const reqH of ['Profile & Goals', 'Verification Heuristics & Edge Cases']) {
      if (!(reqH in parsed.sections)) {
        pushDiag('warning', 'MISSING_HEADING', entity, `Missing mandatory H2 heading "## ${reqH}".`);
      }
    }
    const haystack = stripHtmlCommentsOutsideFences(`${title}\n${summary}\n${parsed.body}`);
    const leaked = technicalTokens.filter((tok) => new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(tok)}([^A-Za-z0-9_]|$)`).test(haystack));
    if (leaked.length > 0) {
      pushDiag(
        'warning',
        'PERSONA_LEAKS_TECHNICAL_NAME',
        entity,
        `Persona must stay outcome/UX focused but mentions internal names: ${Array.from(new Set(leaked)).join(', ')}.`,
      );
    }
    let resolvedUseCases;
    if (focusUseCases.length > 0) {
      resolvedUseCases = focusUseCases.filter((uc) => catalogUseCases.has(uc));
    } else if (actor) {
      resolvedUseCases = Array.from(catalogUseCases.values()).filter((u) => u.actor === actor).map((u) => u.id);
    } else {
      resolvedUseCases = Array.from(catalogUseCases.keys());
    }
    for (const ucId of resolvedUseCases) {
      const uc = catalogUseCases.get(ucId);
      if (uc && !uc.personas.includes(slug)) uc.personas.push(slug);
    }
    personas.push({
      persona: slug,
      title,
      actor,
      summary,
      focusUseCases,
      resolvedUseCases,
      coverage: focusUseCases.length > 0 ? 'focus' : actor ? 'actor' : 'all',
      filePath: path.relative(repoRoot, fp).replace(/\\/g, '/'),
      profile: stripHtmlCommentsOutsideFences(parsed.sections['Profile & Goals'] || ''),
      heuristics: stripHtmlCommentsOutsideFences(parsed.sections['Verification Heuristics & Edge Cases'] || ''),
    });
  }
  return personas;
}

// ---------------------------------------------------------------------------
// Optional Aquila Flow (`agentic-development/aquila-flow.md` + `queues/`)
// ---------------------------------------------------------------------------

function listQueueFiles(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => n.endsWith('.md') && n.toLowerCase() !== 'readme.md')
    .sort();
}

function toStr(v) {
  return v === undefined || v === null ? '' : String(v).trim();
}

function parseFlowConfig(fm, pushDiag) {
  const err = (msg) => pushDiag('error', 'INVALID_FLOW_CONFIG', 'flow:aquila-flow.md', msg);
  const preset = toStr(fm.preset) || null;
  if (!preset || !FLOW_PRESETS.includes(preset)) {
    err(`preset must be one of ${FLOW_PRESETS.join(' | ')} (got ${JSON.stringify(fm.preset ?? null)}).`);
  }
  const agents = [];
  const ids = new Set();
  const rawAgents = Array.isArray(fm.agents) ? fm.agents : [];
  if (rawAgents.length === 0) err('agents must declare at least one agent.');
  for (const [idx, a] of rawAgents.entries()) {
    if (!a || typeof a !== 'object') {
      err(`agents[${idx}] must be a mapping.`);
      continue;
    }
    const id = toStr(a.id);
    if (!AGENT_ID_RE.test(id)) err(`agent "${id || `#${idx}`}": id must be kebab-case.`);
    if (id === 'human') err('"human" is the reserved shared HITL inbox, not an agent.');
    if (ids.has(id)) err(`agent "${id}": duplicate id.`);
    ids.add(id);
    if (!toStr(a.skill)) err(`agent "${id}": skill is required.`);
    const layer = toStr(a.layer);
    if (!/^(product|personas|architecture|implementation|box)$|^(box|implementation):[a-z][a-z0-9_]*(,[a-z][a-z0-9_]*)*$/.test(layer)) {
      err(`agent "${id}": layer "${layer}" must be product | personas | architecture | implementation | box:<name>.`);
    }
    const trigger = toStr(a.trigger) || 'manual';
    if (!FLOW_TRIGGERS.includes(trigger)) err(`agent "${id}": trigger must be one of ${FLOW_TRIGGERS.join(' | ')}.`);
    agents.push({
      id,
      skill: toStr(a.skill),
      layer,
      trigger,
      canMessage: normalizeStringArray(a.can_message),
      usesWorktree: a.uses_worktree === true,
      poll: a.poll === true,
      counts: { pending: 0, 'in-progress': 0, done: 0 },
    });
  }
  for (const a of agents) {
    for (const t of a.canMessage) {
      if (t !== 'human' && !ids.has(t)) err(`agent "${a.id}": can_message target "${t}" is not a declared agent or "human".`);
    }
  }
  if (agents.filter((a) => a.usesWorktree).length > 1) err('Only one agent may set uses_worktree: true.');
  if (agents.some((a) => a.usesWorktree) && !toStr(fm.worktree)) err('worktree is required when an agent sets uses_worktree: true.');
  return { preset, worktree: toStr(fm.worktree) || null, branch: toStr(fm.branch) || null, agents };
}

function lintEnvelope(fm, { fileName, queueName, agents }) {
  const errors = [];
  const roster = new Map(agents.map((a) => [a.id, a]));
  for (const k of ['id', 'from', 'to', 'type', 'thread_id', 'created_at']) {
    if (!toStr(fm[k])) errors.push(`missing required field "${k}"`);
  }
  const expectedId = fileName.replace(/\.md$/i, '');
  if (toStr(fm.id) && toStr(fm.id) !== expectedId) errors.push(`id "${toStr(fm.id)}" must match filename "${expectedId}"`);
  if (toStr(fm.id) && !QUEUE_ID_RE.test(toStr(fm.id))) errors.push(`id "${toStr(fm.id)}" must follow YYYY-MM-DD-NN-slug`);
  for (const k of ['turn', 'max_turns']) {
    if (!Number.isInteger(fm[k]) || fm[k] < 1) errors.push(`"${k}" must be an integer >= 1`);
  }
  const to = toStr(fm.to);
  const from = toStr(fm.from);
  const type = toStr(fm.type);
  if (to && to !== queueName) errors.push(`to "${to}" does not match target queue folder "${queueName}"`);
  if (to && to !== 'human' && !roster.has(to)) errors.push(`to "${to}" is not a declared agent or "human"`);
  if (from && from !== 'human' && !roster.has(from)) errors.push(`from "${from}" is not a declared agent or "human"`);
  if (from && roster.has(from) && to && to !== 'human' && !roster.get(from).canMessage.includes(to)) {
    errors.push(`agent "${from}" is not allowed to message "${to}"`);
  }
  if (type && !FLOW_MESSAGE_TYPES.includes(type)) errors.push(`type "${type}" must be one of ${FLOW_MESSAGE_TYPES.join(' | ')}`);
  if (toStr(fm.created_at) && !ISO_RE.test(toStr(fm.created_at))) errors.push('created_at must be an ISO-8601 timestamp');
  const toAgent = roster.get(to);
  const isExecutorQueue = to === 'cteo' || Boolean(toAgent && toAgent.usesWorktree);
  if (type === 'work-order' && to && !isExecutorQueue) errors.push('type "work-order" may only target the executor queue (cteo)');
  if (isExecutorQueue && to) {
    if (type && type !== 'work-order') errors.push(`messages to "${to}" must be type "work-order"`);
    for (const k of ['target_slices', 'target_libraries', 'depends_on']) {
      if (!Array.isArray(fm[k])) errors.push(`work orders require "${k}" (list)`);
    }
    for (const n of [...normalizeStringArray(fm.target_slices), ...normalizeStringArray(fm.target_libraries)]) {
      if (!BOX_NAME_RE.test(n)) errors.push(`target "${n}" must be a bare snake_case box name`);
    }
    if (!toStr(fm.resume_branch)) errors.push('work orders require "resume_branch"');
  }
  if (to === 'human') {
    if (type && type !== 'hitl-escalation') errors.push('messages to "human" must be type "hitl-escalation"');
    if (!FLOW_AUDIENCES.includes(toStr(fm.audience))) errors.push(`audience must be one of ${FLOW_AUDIENCES.join(' | ')}`);
    if (!FLOW_HITL_REASONS.includes(toStr(fm.reason))) errors.push(`reason must be one of ${FLOW_HITL_REASONS.join(' | ')}`);
    if (!toStr(fm.return_to) || !roster.has(toStr(fm.return_to))) errors.push('return_to must name a declared agent queue');
  }
  return errors;
}

function queueItemFromParsed(parsed, { fp, repoRoot, fileName, queue, status, legacy = false }) {
  const fm = parsed.frontmatter;
  const h1 = parsed.body.match(/^#\s+(?:Work Order:\s*)?(.+)$/m);
  const summarySection = stripHtmlCommentsOutsideFences(
    parsed.sections['Message'] ||
      parsed.sections['1. Objective & Context'] ||
      parsed.sections['1. Objective & Product Purposes'] ||
      parsed.sections['1. Objective'] ||
      parsed.sections['__preamble__'] ||
      '',
  ).slice(0, 1200);
  return {
    id: toStr(fm.id) || fileName.replace(/\.md$/i, ''),
    fileName,
    filePath: path.relative(repoRoot, fp).replace(/\\/g, '/'),
    queue,
    status,
    from: toStr(fm.from) || null,
    to: toStr(fm.to) || null,
    type: toStr(fm.type) || null,
    threadId: toStr(fm.thread_id) || null,
    turn: Number.isInteger(fm.turn) ? fm.turn : null,
    maxTurns: Number.isInteger(fm.max_turns) ? fm.max_turns : null,
    audience: toStr(fm.audience) || null,
    reason: toStr(fm.reason) || null,
    returnTo: toStr(fm.return_to) || null,
    relatedPurposes: normalizeStringArray(fm.related_purposes),
    relatedUseCases: normalizeStringArray(fm.related_use_cases),
    createdAt: toStr(fm.created_at) || null,
    title: h1 ? h1[1].trim() : fileName,
    dependsOn: normalizeStringArray(fm.depends_on).map((d) => d.replace(/\.md$/i, '')),
    targetSlices: normalizeStringArray(fm.target_slices),
    targetLibraries: normalizeStringArray(fm.target_libraries),
    resumeBranch: toStr(fm.resume_branch) || null,
    legacy,
    summarySection,
    body: stripHtmlCommentsOutsideFences(parsed.body).replace(/^#\s+.+(?:\n+|$)/, '').trim(),
    frontmatter: fm,
  };
}

function scanLegacyDevelopmentQueue(repoRoot, queueDir) {
  const items = [];
  const mapping = [
    ['in-progress', 'cteo', 'in-progress'],
    ['human-in-the-loop', 'human', 'pending'],
    ['queue', 'cteo', 'pending'],
    ['completed', 'cteo', 'done'],
  ];
  for (const [legacyStatus, queue, status] of mapping) {
    const sub = path.join(queueDir, legacyStatus);
    for (const f of listQueueFiles(sub)) {
      const fp = path.join(sub, f);
      const parsed = parseMarkdownFile(fp);
      const meta = (label) =>
        (parsed.raw.match(new RegExp(`^-\\s*\\*\\*${label}:\\*\\*\\s*(.+)$`, 'im'))?.[1] || 'none').replace(/`/g, '').trim();
      const csv = (s) =>
        /^none$/i.test(s)
          ? []
          : s
              .split(',')
              .map((x) => x.replace(/\(.*?\)/g, '').replace(/\.md$/i, '').trim())
              .filter(Boolean);
      parsed.frontmatter = {
        id: f.replace(/\.md$/i, ''),
        from: 'cto',
        to: queue,
        type: queue === 'human' ? 'hitl-escalation' : 'work-order',
        target_slices: csv(meta('Target Slices')),
        target_libraries: csv(meta('Target Libraries')),
        depends_on: csv(meta('Depends On')),
        resume_branch: meta('Resume Branch'),
        ...(queue === 'human' ? { audience: 'tech', reason: 'needs-clarification', return_to: 'cteo' } : {}),
      };
      items.push(queueItemFromParsed(parsed, { fp, repoRoot, fileName: f, queue, status, legacy: true }));
    }
  }
  return items;
}

function scanFlow({ repoRoot, pushDiag, lockedBoxes = new Set() }) {
  const agenticDir = path.join(repoRoot, 'agentic-development');
  const flowFile = path.join(agenticDir, 'aquila-flow.md');
  const queuesDir = path.join(agenticDir, 'queues');
  const legacyQueueDir = path.join(agenticDir, 'development-queue');
  const legacyMailboxDir = path.join(agenticDir, 'cto-mailbox');
  const coreOnly = { mode: 'core-only', preset: null, worktree: null, branch: null, legacy: false, configPath: null, agents: [], human: { pending: 0, done: 0 } };

  if (!fs.existsSync(agenticDir)) return { flow: coreOnly, items: [] };

  const hasFlowFile = fs.existsSync(flowFile);
  const hasQueues = fs.existsSync(queuesDir);
  const hasLegacyQueue = fs.existsSync(legacyQueueDir);
  const hasLegacyMailbox = fs.existsSync(legacyMailboxDir);

  if (hasLegacyQueue || hasLegacyMailbox) {
    const found = [hasLegacyQueue ? 'development-queue/' : null, hasLegacyMailbox ? 'cto-mailbox/' : null].filter(Boolean).join(' + ');
    pushDiag(
      'warning',
      'LEGACY_FLOW_LAYOUT',
      'flow:agentic-development',
      `Deprecated Aquila 0.6 layout detected (agentic-development/${found}). Migrate to Aquila 0.7 Flow: add agentic-development/aquila-flow.md (protocol/presets/), move development-queue/{queue,in-progress,completed} -> queues/cteo/{pending,in-progress,done} and human-in-the-loop -> queues/human/pending (adding unified YAML envelopes), and delete cto-mailbox/ (see SET-UP.md "Upgrading from 0.6 to 0.7").`,
    );
  }

  if (!hasFlowFile && !hasQueues) {
    if (!hasLegacyQueue) return { flow: { ...coreOnly, legacy: hasLegacyMailbox }, items: [] };
    const items = scanLegacyDevelopmentQueue(repoRoot, legacyQueueDir);
    const cteo = { id: 'cteo', skill: 'aquila-cteo', layer: 'implementation', trigger: 'cron', canMessage: ['human'], usesWorktree: true, poll: false, counts: { pending: 0, 'in-progress': 0, done: 0 } };
    for (const it of items) if (it.queue === 'cteo') cteo.counts[it.status]++;
    return {
      flow: {
        mode: 'flow',
        preset: null,
        worktree: null,
        branch: null,
        legacy: true,
        configPath: null,
        agents: [cteo],
        human: {
          pending: items.filter((i) => i.queue === 'human' && i.status === 'pending').length,
          done: 0,
        },
      },
      items,
    };
  }

  let config = { preset: null, worktree: null, branch: null, agents: [] };
  if (hasFlowFile) {
    const parsed = parseMarkdownFile(flowFile);
    if (!parsed.hasFrontmatter) {
      pushDiag('error', 'INVALID_FLOW_CONFIG', 'flow:aquila-flow.md', 'agentic-development/aquila-flow.md must start with YAML frontmatter.');
    }
    config = parseFlowConfig(parsed.frontmatter, pushDiag);
  } else {
    pushDiag(
      'warning',
      'MISSING_FLOW_CONFIG',
      'flow:agentic-development',
      'agentic-development/queues/ exists without agentic-development/aquila-flow.md; agents were synthesized from queue folder names (copy a preset from protocol/presets/).',
    );
  }

  const agentById = new Map(config.agents.map((a) => [a.id, a]));
  const queueFolders = hasQueues
    ? fs.readdirSync(queuesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
    : [];
  if (!hasFlowFile) {
    for (const q of queueFolders) {
      if (q === 'human' || agentById.has(q)) continue;
      const synth = { id: q, skill: '', layer: '', trigger: 'manual', canMessage: [], usesWorktree: q === 'cteo', poll: false, counts: { pending: 0, 'in-progress': 0, done: 0 } };
      config.agents.push(synth);
      agentById.set(q, synth);
    }
  }

  const items = [];
  const human = { pending: 0, done: 0 };
  for (const q of queueFolders) {
    const isHuman = q === 'human';
    if (!isHuman && !agentById.has(q)) {
      pushDiag('error', 'INVALID_TARGET_QUEUE', `queue:${q}`, `Queue folder agentic-development/queues/${q}/ has no matching agent in aquila-flow.md.`);
    }
    const states = isHuman ? ['pending', 'done'] : ['pending', 'in-progress', 'done'];
    for (const sub of fs.readdirSync(path.join(queuesDir, q), { withFileTypes: true }).filter((d) => d.isDirectory())) {
      if (!states.includes(sub.name)) {
        pushDiag('error', 'INVALID_QUEUE_STATE', `queue:${q}`, `Invalid state folder "${sub.name}/" (expected ${states.join(', ')}).`);
      }
    }
    for (const status of states) {
      const dir = path.join(queuesDir, q, status);
      const files = listQueueFiles(dir);
      if (status === 'in-progress' && files.length > 1) {
        pushDiag('error', 'QUEUE_CONCURRENCY_VIOLATION', `queue:${q}`, `${files.length} items in in-progress/ violate the concurrency: 1 invariant.`);
      }
      for (const f of files) {
        const fp = path.join(dir, f);
        const parsed = parseMarkdownFile(fp);
        const item = queueItemFromParsed(parsed, { fp, repoRoot, fileName: f, queue: q, status });
        const errs = parsed.hasFrontmatter
          ? lintEnvelope(parsed.frontmatter, { fileName: f, queueName: q, agents: config.agents })
          : ['missing YAML frontmatter envelope'];
        for (const e of errs) {
          pushDiag('error', 'INVALID_QUEUE_ENVELOPE', `queue:${q}/${status}/${f}`, e);
        }
        if (!isHuman && status === 'pending' && item.turn !== null && item.maxTurns !== null && item.turn > item.maxTurns) {
          pushDiag(
            'warning',
            'CIRCUIT_BREAKER_PENDING',
            `queue:${q}/${status}/${f}`,
            `turn ${item.turn} > max_turns ${item.maxTurns}; the next aquila-step.mjs tick will escalate it to queues/human/pending/.`,
          );
        }
        if (!isHuman && status === 'pending' && item.type === 'work-order') {
          const signoff = new Set(normalizeStringArray(parsed.frontmatter.human_signoff));
          const locked = [...item.targetSlices, ...item.targetLibraries].filter((t) => lockedBoxes.has(t) && !signoff.has(t));
          if (locked.length > 0) {
            pushDiag(
              'warning',
              'POLICY_LOCKED_PENDING',
              `queue:${q}/${status}/${f}`,
              `Targets policy.preset: locked box(es) without human_signoff (${locked.join(', ')}); the next aquila-step.mjs tick will escalate it to queues/human/pending/ (reason: policy-locked).`,
            );
          }
        }
        if (isHuman) human[status]++;
        else if (agentById.has(q)) agentById.get(q).counts[status]++;
        items.push(item);
      }
    }
  }

  return {
    flow: {
      mode: 'flow',
      preset: config.preset,
      worktree: config.worktree,
      branch: config.branch,
      legacy: false,
      configPath: hasFlowFile ? 'agentic-development/aquila-flow.md' : null,
      agents: config.agents,
      human,
    },
    items,
  };
}
