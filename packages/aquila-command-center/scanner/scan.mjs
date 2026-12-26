/**
 * Aquila 0.6.20261226 Zero-Dependency Repository Scanner & Governance Linter
 *
 * Pure Node ESM module with zero external dependencies so it can run standalone
 * in CI, inside Vite dev middleware, or via the CLI generator.
 */

import fs from 'node:fs';
import path from 'node:path';

export const AQUILA_VERSION = '0.6.20261226';
export const POLICY_PRESETS = ['fully-automated', 'migration-gated', 'plan-gated', 'locked'];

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
  const queueDir = path.join(repoRoot, 'agentic-development', 'development-queue');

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
          };
          parsedUseCases.push(ucEntry);
          catalogUseCases.set(ucId, ucEntry);
        }

        const hasUseCases = parsedUseCases.length > 0;

        // Unified `own_capabilities` single-gate rule (`0.6.20261226`):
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

  const queueItems = [];
  if (fs.existsSync(queueDir)) {
    for (const status of ['in-progress', 'human-in-the-loop', 'queue', 'completed']) {
      const sub = path.join(queueDir, status);
      if (!fs.existsSync(sub)) continue;
      for (const f of fs
        .readdirSync(sub)
        .filter((n) => n.endsWith('.md') && n.toLowerCase() !== 'readme.md')
        .sort()) {
        const fp = path.join(sub, f);
        const parsed = parseMarkdownFile(fp);
        const h1 = parsed.raw.match(/^#\s+(?:Work Order:\s*)?(.+)$/m);
        const dep = (parsed.raw.match(/^-\s*\*\*Depends On:\*\*\s*(.+)$/im)?.[1] || 'none').replace(/`/g, '').trim();
        const targetSlicesRaw = (parsed.raw.match(/^-\s*\*\*Target Slices:\*\*\s*(.+)$/im)?.[1] || 'none')
          .replace(/`/g, '')
          .trim();
        const targetLibsRaw = (parsed.raw.match(/^-\s*\*\*Target Libraries:\*\*\s*(.+)$/im)?.[1] || 'none')
          .replace(/`/g, '')
          .trim();
        const parseCsvTargets = (s) =>
          /^none$/i.test(s)
            ? []
            : s
                .split(',')
                .map((x) => x.replace(/\(.*?\)/g, '').trim())
                .filter(Boolean);

        queueItems.push({
          id: f.replace(/\.md$/i, ''),
          fileName: f,
          filePath: path.relative(repoRoot, fp).replace(/\\/g, '/'),
          status,
          title: h1 ? h1[1].trim() : f,
          dependsOn: /^none$/i.test(dep) ? null : dep,
          targetSlices: parseCsvTargets(targetSlicesRaw),
          targetLibraries: parseCsvTargets(targetLibsRaw),
          summarySection: stripHtmlCommentsOutsideFences(
            parsed.sections['1. Objective & Context'] ||
              parsed.sections['1. Objective & Product Purposes'] ||
              parsed.sections['1. Objective & Product Intentions'] ||
              parsed.sections['1. Objective'] ||
              parsed.sections['__preamble__'] ||
              '',
          ).slice(0, 1200),
          body: stripHtmlCommentsOutsideFences(parsed.body)
            .replace(/^#\s+.+(?:\n+|$)/, '')
            .trim(),
        });
      }
    }
  }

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
      stats: {
        purposes: purposesMap.size,
        useCases: catalogUseCases.size,
        slices: slices.length,
        libraries: libraries.length,
        capabilities: slices.reduce((acc, s) => acc + s.capabilities.length, 0),
        dbTables: slices.reduce((acc, s) => acc + s.dbTables.length, 0),
        workOrders: queueItems.length,
        errors,
        warnings,
      },
    },
    hostGlue,
    purposes: Array.from(purposesMap.values()),
    slices,
    libraries,
    queueItems,
    diagnostics,
  };
}
