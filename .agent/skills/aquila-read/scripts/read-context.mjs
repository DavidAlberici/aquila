#!/usr/bin/env node
/**
 * Aquila Deterministic Contract Reader (`0.6.20261226`)
 * Zero-dependency Node.js ESM script for `aquila-read`.
 *
 * Strictly enforces the Aquila Blindfold: reads ONLY Aquila contract `.md` files
 * (`aquila-*purposes*.md`, `aquila-library-*.md`, `aquila-slice-*.md`, and
 * `capabilities/*.md`), never internal source code.
 */

import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_MAX_KB = 100;
const DEFAULT_MAX_ITEMS = 20;
const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  'coverage',
  '.turbo',
]);

function printUsage() {
  console.log(`Usage: node read-context.mjs [target-repo] [options]

Options:
  --repo <path>                  Target Aquila repository root (defaults to cwd)
  --slices <s1,s2>               Drill into capabilities/*.md for specific slice(s)
  --use-cases <uc1,uc2>          Drill into capabilities/*.md linked to specific use case(s)
  --capabilities <slice/cap,...> Drill into specific capability contract(s)
  --frontmatter-only             Emit YAML frontmatter + H1/H2 headings only
  --max-kb <number>              Soft threshold in KB for full load & level warnings (default: 100)
  --threshold <bytes>            Override threshold in exact bytes (default: 102400)
  -h, --help                     Show this help message`);
}

function parseCsvFlag(rawValues) {
  const result = [];
  for (const val of rawValues) {
    for (const part of String(val).split(',')) {
      const trimmed = part.trim();
      if (trimmed && !result.includes(trimmed)) {
        result.push(trimmed);
      }
    }
  }
  return result;
}

function parseArgs(argv) {
  let repoPath = null;
  const rawSlices = [];
  const rawUseCases = [];
  const rawCapabilities = [];
  let frontmatterOnly = false;
  let maxKb = DEFAULT_MAX_KB;
  let thresholdBytesOverride = null;
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '--frontmatter-only') {
      frontmatterOnly = true;
    } else if (arg === '--repo' && argv[i + 1]) {
      repoPath = argv[++i];
    } else if (arg.startsWith('--repo=')) {
      repoPath = arg.slice('--repo='.length);
    } else if (arg === '--slices' && argv[i + 1]) {
      rawSlices.push(argv[++i]);
    } else if (arg.startsWith('--slices=')) {
      rawSlices.push(arg.slice('--slices='.length));
    } else if (arg === '--use-cases' && argv[i + 1]) {
      rawUseCases.push(argv[++i]);
    } else if (arg.startsWith('--use-cases=')) {
      rawUseCases.push(arg.slice('--use-cases='.length));
    } else if (arg === '--capabilities' && argv[i + 1]) {
      rawCapabilities.push(argv[++i]);
    } else if (arg.startsWith('--capabilities=')) {
      rawCapabilities.push(arg.slice('--capabilities='.length));
    } else if (arg === '--max-kb' && argv[i + 1]) {
      const parsed = Number(argv[++i]);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid --max-kb value: ${argv[i]}`);
      }
      maxKb = parsed;
    } else if (arg.startsWith('--max-kb=')) {
      const raw = arg.slice('--max-kb='.length);
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid --max-kb value: ${raw}`);
      }
      maxKb = parsed;
    } else if (arg === '--threshold' && argv[i + 1]) {
      const parsed = Number(argv[++i]);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid --threshold value: ${argv[i]}`);
      }
      thresholdBytesOverride = Math.round(parsed);
    } else if (arg.startsWith('--threshold=')) {
      const raw = arg.slice('--threshold='.length);
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid --threshold value: ${raw}`);
      }
      thresholdBytesOverride = Math.round(parsed);
    } else if (!arg.startsWith('-') && repoPath === null) {
      repoPath = arg;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  return {
    help,
    repoRoot: path.resolve(repoPath || process.cwd()),
    slicesFilter: parseCsvFlag(rawSlices),
    useCasesFilter: parseCsvFlag(rawUseCases),
    capabilitiesFilter: parseCsvFlag(rawCapabilities),
    frontmatterOnly,
    thresholdBytes: thresholdBytesOverride ?? Math.round(maxKb * 1024),
  };
}

function toPosixRel(repoRoot, absPath) {
  return path.relative(repoRoot, absPath).replace(/\\/g, '/');
}

function compareAscii(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function readContractEntry(repoRoot, absPath) {
  const rawBuffer = fs.readFileSync(absPath);
  const content = rawBuffer.toString('utf8').replace(/^\uFEFF/, '');
  return {
    absPath,
    relPath: toPosixRel(repoRoot, absPath),
    fileName: path.basename(absPath),
    bytes: rawBuffer.byteLength,
    content,
  };
}

function cleanScalarToken(raw) {
  let val = String(raw || '').replace(/\s+#.*$/, '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  if (!val || val === 'null' || val === '~') return null;
  return val;
}

function extractFrontmatterBlock(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const endIdx = normalized.indexOf('\n---', 4);
  if (endIdx === -1) return null;
  return normalized.slice(4, endIdx);
}

function extractSimpleFrontmatterField(content, key) {
  const fmBlock = extractFrontmatterBlock(content);
  if (!fmBlock) return null;
  const regex = new RegExp(`^${key}\\s*:\\s*(.*)$`, 'm');
  const match = fmBlock.match(regex);
  if (!match) return null;
  return cleanScalarToken(match[1]);
}

function extractFrontmatterStringList(content, key) {
  const fmBlock = extractFrontmatterBlock(content);
  if (!fmBlock) return [];
  const lines = fmBlock.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(new RegExp(`^(\\s*)${key}\\s*:\\s*(.*)$`));
    if (!m) continue;
    const keyIndent = m[1].length;
    const inlineRest = m[2].replace(/\s+#.*$/, '').trim();
    if (inlineRest.startsWith('[') && inlineRest.endsWith(']')) {
      const inner = inlineRest.slice(1, -1).trim();
      if (!inner) return [];
      return inner
        .split(',')
        .map((x) => cleanScalarToken(x))
        .filter(Boolean);
    }
    if (inlineRest) {
      const single = cleanScalarToken(inlineRest);
      return single ? [single] : [];
    }
    const items = [];
    for (let j = i + 1; j < lines.length; j++) {
      const sub = lines[j];
      if (!sub.trim() || sub.trim().startsWith('#')) continue;
      const subIndent = (sub.match(/^\s*/) ?? [''])[0].length;
      const trimmed = sub.trim();
      if (subIndent < keyIndent) break;
      if (subIndent === keyIndent && !trimmed.startsWith('-')) break;
      if (trimmed.startsWith('-')) {
        const val = cleanScalarToken(trimmed.slice(1));
        if (val) items.push(val);
      } else {
        break;
      }
    }
    return items;
  }
  return [];
}

function extractFrontmatterAndHeadings(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const out = [];
  let idx = 0;

  if (lines[0]?.trim() === '---') {
    out.push('---');
    idx = 1;
    while (idx < lines.length) {
      out.push(lines[idx]);
      if (lines[idx].trim() === '---') {
        idx++;
        break;
      }
      idx++;
    }
  }

  let inFence = false;
  const headings = [];
  for (; idx < lines.length; idx++) {
    const line = lines[idx];
    const trimmed = line.trim();
    if (/^(```|~~~)/.test(trimmed)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^#{1,2}\s+\S/.test(trimmed)) {
      headings.push(trimmed);
    }
  }

  if (headings.length > 0) {
    if (out.length > 0) out.push('');
    out.push(...headings);
  }

  return out.join('\n').trim();
}

function isPurposesFileName(name) {
  return /^aquila-.*purposes.*\.md$/i.test(name) && !/-template\.md$/i.test(name);
}

function isLibraryFileName(name) {
  return /^aquila-library-.*\.md$/i.test(name) && !/-template\.md$/i.test(name);
}

function isSliceFileName(name) {
  return /^aquila-slice-.*\.md$/i.test(name) && !/-template\.md$/i.test(name);
}

function discoverPurposes(repoRoot) {
  const entries = [];

  // 1. Root-level aquila-*purposes*.md (`aquila-purposes.md` always first)
  if (fs.existsSync(repoRoot)) {
    const rootFiles = fs
      .readdirSync(repoRoot, { withFileTypes: true })
      .filter((d) => d.isFile() && isPurposesFileName(d.name))
      .map((d) => d.name)
      .sort((a, b) => {
        if (a.toLowerCase() === 'aquila-purposes.md') return -1;
        if (b.toLowerCase() === 'aquila-purposes.md') return 1;
        return compareAscii(a, b);
      });

    for (const f of rootFiles) {
      entries.push(readContractEntry(repoRoot, path.join(repoRoot, f)));
    }
  }

  // 2. Optional nested aquila-*purposes*.md inside aquila-slices/
  const slicesRoot = path.join(repoRoot, 'aquila-slices');
  if (fs.existsSync(slicesRoot)) {
    const nested = [];
    const walk = (dir, depth) => {
      for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
        if (d.isDirectory()) {
          if (IGNORED_DIRS.has(d.name) || d.name === 'capabilities') continue;
          walk(path.join(dir, d.name), depth + 1);
        } else if (d.isFile() && isPurposesFileName(d.name)) {
          const entry = readContractEntry(repoRoot, path.join(dir, d.name));
          nested.push({ depth, entry });
        }
      }
    };
    walk(slicesRoot, 0);
    nested.sort(
      (a, b) => a.depth - b.depth || compareAscii(a.entry.relPath, b.entry.relPath),
    );
    for (const item of nested) entries.push(item.entry);
  }

  return entries;
}

function discoverLibraries(repoRoot) {
  const libsRoot = path.join(repoRoot, 'aquila-libraries');
  if (!fs.existsSync(libsRoot)) return [];

  const found = [];
  const walk = (dir, depth) => {
    const dirEntries = fs.readdirSync(dir, { withFileTypes: true });
    const libMds = dirEntries
      .filter((d) => d.isFile() && isLibraryFileName(d.name))
      .map((d) => d.name)
      .sort(compareAscii);

    if (libMds.length > 0) {
      const files = libMds.map((f) => readContractEntry(repoRoot, path.join(dir, f)));
      const primary = files.find((f) => !f.fileName.endsWith('-plan.md')) || files[0];
      const libName =
        extractSimpleFrontmatterField(primary.content, 'library') ||
        primary.fileName.replace(/^aquila-library-/, '').replace(/(-plan)?\.md$/i, '') ||
        path.basename(dir);
      found.push({
        name: libName,
        depth,
        relDir: toPosixRel(repoRoot, dir),
        files,
        bytes: files.reduce((sum, f) => sum + f.bytes, 0),
      });
    }

    for (const d of dirEntries) {
      if (d.isDirectory() && !IGNORED_DIRS.has(d.name)) {
        walk(path.join(dir, d.name), depth + 1);
      }
    }
  };

  walk(libsRoot, 0);
  found.sort((a, b) => a.depth - b.depth || compareAscii(a.relDir, b.relDir));
  return found;
}

function discoverSlices(repoRoot) {
  const slicesRoot = path.join(repoRoot, 'aquila-slices');
  if (!fs.existsSync(slicesRoot)) return [];

  const found = [];
  const walk = (dir, depth) => {
    const dirEntries = fs.readdirSync(dir, { withFileTypes: true });
    const sliceMds = dirEntries
      .filter((d) => d.isFile() && isSliceFileName(d.name))
      .map((d) => d.name)
      .sort(compareAscii);

    if (sliceMds.length > 0) {
      const sliceFiles = sliceMds.map((f) => readContractEntry(repoRoot, path.join(dir, f)));
      const primary =
        sliceFiles.find((f) => !f.fileName.endsWith('-plan.md')) || sliceFiles[0];
      const sliceName =
        extractSimpleFrontmatterField(primary.content, 'slice') ||
        primary.fileName.replace(/^aquila-slice-/, '').replace(/(-plan)?\.md$/i, '') ||
        path.basename(dir);
      const parent = extractSimpleFrontmatterField(primary.content, 'parent');

      const capDir = path.join(dir, 'capabilities');
      const capabilities = [];
      if (fs.existsSync(capDir) && fs.statSync(capDir).isDirectory()) {
        const capNames = fs
          .readdirSync(capDir, { withFileTypes: true })
          .filter(
            (d) =>
              d.isFile() &&
              d.name.toLowerCase().endsWith('.md') &&
              d.name.toLowerCase() !== 'readme.md' &&
              !/-template\.md$/i.test(d.name),
          )
          .map((d) => d.name)
          .sort(compareAscii);

        for (const capName of capNames) {
          const capEntry = readContractEntry(repoRoot, path.join(capDir, capName));
          const slug = capName.replace(/\.md$/i, '');
          const useCases = extractFrontmatterStringList(capEntry.content, 'use_cases');
          const purposes = extractFrontmatterStringList(capEntry.content, 'purposes');
          capabilities.push({
            ...capEntry,
            slug,
            slice: sliceName,
            useCases,
            purposes,
          });
        }
      }

      found.push({
        name: sliceName,
        parent: parent || null,
        depth,
        relDir: toPosixRel(repoRoot, dir),
        sliceFiles,
        sliceBytes: sliceFiles.reduce((sum, f) => sum + f.bytes, 0),
        capabilities,
        capabilitiesBytes: capabilities.reduce((sum, c) => sum + c.bytes, 0),
      });
    }

    for (const d of dirEntries) {
      if (!d.isDirectory()) continue;
      if (IGNORED_DIRS.has(d.name) || d.name === 'capabilities') continue;
      walk(path.join(dir, d.name), depth + 1);
    }
  };

  walk(slicesRoot, 0);
  found.sort((a, b) => a.depth - b.depth || compareAscii(a.relDir, b.relDir));
  return found;
}

function formatKb(bytes) {
  return (bytes / 1024).toFixed(1);
}

function computeLevelWarnings({
  purposes,
  libraries,
  slices,
  thresholdBytes,
  maxItems = DEFAULT_MAX_ITEMS,
}) {
  const warnings = [];
  const limitDesc = `${maxItems} items / ${formatKb(thresholdBytes)} KB`;

  const purposesBytes = purposes.reduce((s, f) => s + f.bytes, 0);
  if (purposes.length > maxItems || purposesBytes > thresholdBytes) {
    warnings.push(
      `Purposes level has ${purposes.length} files (${formatKb(purposesBytes)} KB), exceeding soft limit (${limitDesc}); consider trimming verbose prose.`,
    );
  }

  const librariesBytes = libraries.reduce((s, l) => s + l.bytes, 0);
  if (libraries.length > maxItems || librariesBytes > thresholdBytes) {
    warnings.push(
      `Libraries level has ${libraries.length} libraries (${formatKb(librariesBytes)} KB), exceeding soft limit (${limitDesc}); consider consolidating utilities or trimming prose.`,
    );
  }

  // Group slices by logical parent (`null` = root level; `<parent>` = child slice level)
  const sliceGroups = new Map();
  for (const s of slices) {
    const key = s.parent || '__root__';
    if (!sliceGroups.has(key)) sliceGroups.set(key, []);
    sliceGroups.get(key).push(s);
  }

  let warnedAllSlicesBytes = false;
  for (const [key, group] of sliceGroups.entries()) {
    const groupBytes = group.reduce((sum, s) => sum + s.sliceBytes, 0);
    if (group.length > maxItems || groupBytes > thresholdBytes) {
      const label =
        key === '__root__' ? 'Root slices level' : `Child slices of "${key}"`;
      warnings.push(
        `${label} has ${group.length} slices (${formatKb(groupBytes)} KB), exceeding soft limit (${limitDesc}); consider grouping/nesting under parent slices or trimming prose.`,
      );
      if (key === '__root__' && group.length === slices.length) {
        warnedAllSlicesBytes = true;
      }
    }
  }

  const allSlicesLevel1Bytes = slices.reduce((sum, s) => sum + s.sliceBytes, 0);
  if (!warnedAllSlicesBytes && allSlicesLevel1Bytes > thresholdBytes) {
    warnings.push(
      `Combined Level-1 slice overviews total ${formatKb(allSlicesLevel1Bytes)} KB across ${slices.length} slices (threshold ${formatKb(thresholdBytes)} KB); consider trimming verbose slice prose.`,
    );
  }

  for (const s of slices) {
    if (s.capabilities.length > maxItems || s.capabilitiesBytes > thresholdBytes) {
      warnings.push(
        `Slice "${s.name}" capabilities sublevel has ${s.capabilities.length} capabilities (${formatKb(s.capabilitiesBytes)} KB), exceeding soft limit (${limitDesc}); consider delegating to child slices or trimming prose.`,
      );
    }
  }

  return warnings;
}

function renderFileSection(entry, frontmatterOnly) {
  const body = frontmatterOnly
    ? extractFrontmatterAndHeadings(entry.content)
    : entry.content.trimEnd();
  return `# FILE: ${entry.relPath}\n${body}\n`;
}

function renderYamlHeader({ mode, totalRepoBytes, returnedBytes, warnings, extraFields = [] }) {
  const lines = ['---', `mode: ${mode}`];
  for (const [k, v] of extraFields) {
    lines.push(`${k}: ${v}`);
  }
  lines.push(`total_repo_contracts_kb: ${formatKb(totalRepoBytes)}`);
  lines.push(`returned_kb: ${formatKb(returnedBytes)}`);
  lines.push(`est_tokens: ${Math.round(returnedBytes / 4)}`);
  if (warnings.length === 0) {
    lines.push('warnings: []');
  } else {
    lines.push('warnings:');
    for (const w of warnings) {
      lines.push(`  - ${JSON.stringify(w)}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

function formatManifestCapabilityEntry(cap) {
  if (cap.useCases && cap.useCases.length > 0) {
    return `${cap.fileName} [use_cases: ${cap.useCases.join(', ')}]`;
  }
  if (cap.purposes && cap.purposes.length > 0) {
    return `${cap.fileName} [purposes: ${cap.purposes.join(', ')}]`;
  }
  return cap.fileName;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printUsage();
    return;
  }

  if (!fs.existsSync(opts.repoRoot) || !fs.statSync(opts.repoRoot).isDirectory()) {
    throw new Error(`Repository directory does not exist: ${opts.repoRoot}`);
  }

  const purposes = discoverPurposes(opts.repoRoot);
  const libraries = discoverLibraries(opts.repoRoot);
  const slices = discoverSlices(opts.repoRoot);

  const purposesBytes = purposes.reduce((s, f) => s + f.bytes, 0);
  const librariesBytes = libraries.reduce((s, l) => s + l.bytes, 0);
  const slicesBytes = slices.reduce((s, sl) => s + sl.sliceBytes, 0);
  const capabilitiesBytes = slices.reduce((s, sl) => s + sl.capabilitiesBytes, 0);
  const totalRepoBytes = purposesBytes + librariesBytes + slicesBytes + capabilitiesBytes;

  const warnings = computeLevelWarnings({
    purposes,
    libraries,
    slices,
    thresholdBytes: opts.thresholdBytes,
  });

  const sliceByName = new Map(slices.map((s) => [s.name, s]));
  const sections = [];
  const extraFields = [];
  let mode = 'full';
  let returnedContractBytes = 0;
  let manifestSection = '';

  const isDrillDown =
    opts.slicesFilter.length > 0 ||
    opts.useCasesFilter.length > 0 ||
    opts.capabilitiesFilter.length > 0;

  if (opts.frontmatterOnly) {
    extraFields.push(['frontmatter_only', 'true']);
  }

  if (isDrillDown) {
    mode = 'drill-down';
    const emittedPaths = new Set();

    if (opts.slicesFilter.length > 0) {
      extraFields.push([
        'requested_slices',
        `[${opts.slicesFilter.map((s) => JSON.stringify(s)).join(', ')}]`,
      ]);
      for (const reqSlice of opts.slicesFilter) {
        const target = sliceByName.get(reqSlice);
        if (!target) {
          const available = slices.map((s) => s.name).join(', ') || 'none';
          warnings.push(
            `Requested slice "${reqSlice}" was not found (available slices: ${available}).`,
          );
          continue;
        }
        if (target.capabilities.length === 0) {
          warnings.push(`Slice "${reqSlice}" has 0 capability files in capabilities/.`);
          continue;
        }
        for (const cap of target.capabilities) {
          if (emittedPaths.has(cap.relPath)) continue;
          emittedPaths.add(cap.relPath);
          const rendered = renderFileSection(cap, opts.frontmatterOnly);
          sections.push(rendered);
          returnedContractBytes += opts.frontmatterOnly
            ? Buffer.byteLength(rendered, 'utf8')
            : cap.bytes;
        }
      }
    }

    if (opts.useCasesFilter.length > 0) {
      extraFields.push([
        'requested_use_cases',
        `[${opts.useCasesFilter.map((u) => JSON.stringify(u)).join(', ')}]`,
      ]);
      const allCaps = slices.flatMap((s) => s.capabilities);
      for (const reqUc of opts.useCasesFilter) {
        const matched = allCaps.filter((c) => c.useCases.includes(reqUc));
        if (matched.length === 0) {
          warnings.push(
            `No capabilities declare "${reqUc}" in frontmatter "use_cases".`,
          );
          continue;
        }
        for (const cap of matched) {
          if (emittedPaths.has(cap.relPath)) continue;
          emittedPaths.add(cap.relPath);
          const rendered = renderFileSection(cap, opts.frontmatterOnly);
          sections.push(rendered);
          returnedContractBytes += opts.frontmatterOnly
            ? Buffer.byteLength(rendered, 'utf8')
            : cap.bytes;
        }
      }
    }

    if (opts.capabilitiesFilter.length > 0) {
      extraFields.push([
        'requested_capabilities',
        `[${opts.capabilitiesFilter.map((c) => JSON.stringify(c)).join(', ')}]`,
      ]);
      for (const reqCap of opts.capabilitiesFilter) {
        const clean = reqCap.replace(/\\/g, '/').replace(/\.md$/i, '');
        const slashIdx = clean.indexOf('/');
        if (slashIdx === -1) {
          warnings.push(
            `Invalid --capabilities specifier "${reqCap}" (expected "<slice>/<capability>").`,
          );
          continue;
        }
        const slicePart = clean.slice(0, slashIdx);
        const capSlug = clean.slice(slashIdx + 1).replace(/^capabilities\//, '');
        const targetSlice = sliceByName.get(slicePart);
        if (!targetSlice) {
          warnings.push(`Slice "${slicePart}" not found for capability "${reqCap}".`);
          continue;
        }
        const cap = targetSlice.capabilities.find(
          (c) => c.slug === capSlug || c.slug.replace(/-plan$/, '') === capSlug,
        );
        if (!cap) {
          const availCaps = targetSlice.capabilities.map((c) => c.slug).join(', ') || 'none';
          warnings.push(
            `Capability "${capSlug}" not found in slice "${slicePart}" (available: ${availCaps}).`,
          );
          continue;
        }
        if (emittedPaths.has(cap.relPath)) continue;
        emittedPaths.add(cap.relPath);
        const rendered = renderFileSection(cap, opts.frontmatterOnly);
        sections.push(rendered);
        returnedContractBytes += opts.frontmatterOnly
          ? Buffer.byteLength(rendered, 'utf8')
          : cap.bytes;
      }
    }
  } else if (totalRepoBytes <= opts.thresholdBytes) {
    mode = 'full';
    const allEntries = [
      ...purposes,
      ...libraries.flatMap((l) => l.files),
      ...slices.flatMap((s) => s.sliceFiles),
      ...slices.flatMap((s) => s.capabilities),
    ];
    for (const entry of allEntries) {
      const rendered = renderFileSection(entry, opts.frontmatterOnly);
      sections.push(rendered);
      returnedContractBytes += opts.frontmatterOnly
        ? Buffer.byteLength(rendered, 'utf8')
        : entry.bytes;
    }
  } else {
    mode = 'level-1';
    const level1Entries = [
      ...purposes,
      ...libraries.flatMap((l) => l.files),
      ...slices.flatMap((s) => s.sliceFiles),
    ];
    for (const entry of level1Entries) {
      const rendered = renderFileSection(entry, opts.frontmatterOnly);
      sections.push(rendered);
      returnedContractBytes += opts.frontmatterOnly
        ? Buffer.byteLength(rendered, 'utf8')
        : entry.bytes;
    }

    const manifestLines = [
      '# SUBLEVEL MANIFEST (Not Loaded — Drill Down with --slices or --use-cases)',
    ];
    for (const s of slices) {
      const countLabel = `${s.capabilities.length} ${s.capabilities.length === 1 ? 'capability' : 'capabilities'}`;
      const capList =
        s.capabilities.length > 0
          ? s.capabilities.map((c) => formatManifestCapabilityEntry(c)).join(', ')
          : 'none';
      manifestLines.push(
        `- ${s.name} (${countLabel}, ${formatKb(s.capabilitiesBytes)} KB): ${capList}`,
      );
    }
    manifestSection = `${manifestLines.join('\n')}\n`;
  }

  const header = renderYamlHeader({
    mode,
    totalRepoBytes,
    returnedBytes: returnedContractBytes,
    warnings,
    extraFields,
  });

  const outputParts = [header];
  if (sections.length > 0) {
    outputParts.push(sections.join('\n'));
  }
  if (manifestSection) {
    outputParts.push(manifestSection);
  }

  process.stdout.write(`${outputParts.join('\n\n').trimEnd()}\n`);
}

try {
  main();
} catch (err) {
  console.error(`aquila-read error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
