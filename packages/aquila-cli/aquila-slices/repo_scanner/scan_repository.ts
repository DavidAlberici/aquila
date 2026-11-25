// @aquila-slice repo_scanner
// @aquila-capability scan_repository

import fs from 'node:fs';
import path from 'node:path';
import {
  AQUILA_VERSION,
  POLICY_PRESETS,
  type AquilaModel,
  type CapabilitySpec,
  type Diagnostic,
  type DiagnosticSeverity,
  type IntentionEntry,
  type LibrarySpec,
  type PolicyPreset,
  type SliceNode,
  type WorkOrderGateTag,
  type WorkOrderItem,
  type WorkOrderStatus,
} from '../../aquila-libraries/aquila_schema/index.js';
import {
  normalizeCalls,
  normalizePolicy,
  normalizeStringArray,
  parseDatabaseTables,
  parseMarkdownFile,
  parseNfrItems,
  slugToTitle,
  stripHtmlCommentsOutsideFences,
} from './markdown-parser.js';

export interface ScanPaths {
  repoRoot: string;
  slicesDir: string;
  librariesDir: string | null;
  intentionsFile: string | null;
  queueDir: string | null;
}

function toPosixRelative(fromDir: string, targetPath: string): string {
  return path.relative(fromDir, targetPath).replace(/\\/g, '/');
}

function findQueueDirInRoot(root: string): string | null {
  const agenticQueue = path.join(root, 'agentic-development', 'development-queue');
  if (fs.existsSync(agenticQueue) && fs.statSync(agenticQueue).isDirectory()) {
    return agenticQueue;
  }
  const directQueue = path.join(root, 'development-queue');
  if (fs.existsSync(directQueue) && fs.statSync(directQueue).isDirectory()) {
    return directQueue;
  }
  return null;
}

/**
 * Resolves Aquila repository directories and optional intentions/queue paths.
 * Defaults to `process.cwd()`. Walks up to 3 parent directories to locate
 * `agentic-development/development-queue/` (or `development-queue/`) in monorepos.
 */
export function resolveScanPaths(targetPath?: string): ScanPaths {
  const absTarget = path.resolve(targetPath && targetPath.trim() ? targetPath : process.cwd());
  if (!fs.existsSync(absTarget)) {
    throw new Error(`Target path does not exist: ${absTarget}`);
  }

  let repoRoot = absTarget;
  let slicesDir: string;
  let librariesDir: string | null = null;
  let intentionsFile: string | null = null;
  let queueDir: string | null = null;

  const directSlices = path.join(absTarget, 'aquila-slices');
  if (fs.existsSync(directSlices) && fs.statSync(directSlices).isDirectory()) {
    repoRoot = absTarget;
    slicesDir = directSlices;
  } else {
    const entries = fs.readdirSync(absTarget, { withFileTypes: true });
    const looksLikeSlicesDir =
      path.basename(absTarget) === 'aquila-slices' ||
      entries.some(
        (d) =>
          d.isDirectory() &&
          (fs.existsSync(path.join(absTarget, d.name, `aquila-slice-${d.name}.md`)) ||
            fs.existsSync(path.join(absTarget, d.name, `aquila-slice-${d.name}-plan.md`))),
      );

    if (looksLikeSlicesDir) {
      slicesDir = absTarget;
      repoRoot = path.basename(absTarget) === 'aquila-slices' ? path.dirname(absTarget) : absTarget;
    } else {
      slicesDir = directSlices;
      repoRoot = absTarget;
    }
  }

  const baseRoots = Array.from(new Set([repoRoot, path.dirname(slicesDir)]));
  for (const root of baseRoots) {
    const libPath = path.join(root, 'aquila-libraries');
    if (!librariesDir && fs.existsSync(libPath) && fs.statSync(libPath).isDirectory()) {
      librariesDir = libPath;
    }
    const intPath = path.join(root, 'aquila-intentions.md');
    if (!intentionsFile && fs.existsSync(intPath) && fs.statSync(intPath).isFile()) {
      intentionsFile = intPath;
    }
  }

  // Locate queue directory at repoRoot (or slices parent), walking up to 3 parent directories
  const queueCandidates: string[] = [...baseRoots];
  let cursor = repoRoot;
  for (let depth = 1; depth <= 3; depth++) {
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    queueCandidates.push(parent);
    cursor = parent;
  }

  for (const candidate of queueCandidates) {
    const found = findQueueDirInRoot(candidate);
    if (found) {
      queueDir = found;
      break;
    }
  }

  return { repoRoot, slicesDir, librariesDir, intentionsFile, queueDir };
}

function parseMetaList(rawVal: string): string[] {
  if (!rawVal) return [];
  const cleaned = rawVal.replace(/`/g, '').trim();
  if (!cleaned || /^none$/i.test(cleaned) || /^null$/i.test(cleaned) || /^n\/a$/i.test(cleaned)) {
    return [];
  }
  return cleaned
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter((s) => s && !/^none$/i.test(s));
}

function parseWorkOrderFile(repoRoot: string, filePath: string, status: WorkOrderStatus): WorkOrderItem {
  const parsed = parseMarkdownFile(filePath);
  const raw = parsed.raw;
  const fileName = path.basename(filePath);
  const defaultId = fileName.replace(/\.md$/i, '');

  const h1Match = raw.match(/^#\s+(?:Work Order:\s*)?(.+)$/m);
  const title = h1Match ? h1Match[1].trim() : slugToTitle(defaultId);

  const metaSection = parsed.sections['Queue Metadata'] || raw;
  const extractField = (label: string): string => {
    const re = new RegExp(`^-\\s*\\*\\*${label}:\\*\\*\\s*(.+)$`, 'im');
    const m = metaSection.match(re);
    return m ? m[1].trim() : '';
  };

  const id = extractField('ID').replace(/`/g, '').trim() || defaultId;
  const createdBy = extractField('Created By').replace(/`/g, '').trim() || 'aquila-cto';
  const targetSlices = parseMetaList(extractField('Target Slices'));
  const targetLibraries = parseMetaList(extractField('Target Libraries'));
  const dependsOnRaw = extractField('Depends On').replace(/`/g, '').trim();
  const dependsOn = dependsOnRaw && !/^none$/i.test(dependsOnRaw) ? dependsOnRaw : null;
  const resumeBranchRaw = extractField('Resume Branch').replace(/`/g, '').trim();
  const resumeBranch = resumeBranchRaw && !/^none$/i.test(resumeBranchRaw) ? resumeBranchRaw : null;

  let gateTag: WorkOrderGateTag = null;
  if (/\[APPROVAL_NEEDED\]/i.test(raw)) gateTag = 'APPROVAL_NEEDED';
  else if (/\[ERROR\]/i.test(raw)) gateTag = 'ERROR';

  const objectiveMarkdown = stripHtmlCommentsOutsideFences(
    parsed.sections['1. Objective & Context'] || parsed.sections['Objective & Context'] || '',
  );
  const specsMarkdown = stripHtmlCommentsOutsideFences(
    parsed.sections['2. Target Slice / Library Specifications'] ||
      parsed.sections['Target Slice / Library Specifications'] ||
      '',
  );
  const glueMarkdown = stripHtmlCommentsOutsideFences(
    parsed.sections['3. Host Glue Wiring (`app/`)'] || parsed.sections['3. Host Glue Wiring'] || '',
  );
  const decisionsMarkdown = stripHtmlCommentsOutsideFences(
    parsed.sections['4. Human Decisions / Approvals Log'] ||
      parsed.sections['Human Decisions / Approvals Log'] ||
      '',
  );
  const receiptMarkdown = stripHtmlCommentsOutsideFences(
    parsed.sections['5. Execution Receipt (Filled by CTEO)'] ||
      parsed.sections['5. Execution Receipt'] ||
      '',
  );

  const summary = objectiveMarkdown
    .replace(/[#*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);

  return {
    id,
    fileName,
    filePath: toPosixRelative(repoRoot, filePath),
    status,
    gateTag,
    title,
    summary,
    createdBy,
    targetSlices,
    targetLibraries,
    dependsOn,
    resumeBranch,
    objectiveMarkdown,
    specsMarkdown,
    glueMarkdown,
    decisionsMarkdown,
    receiptMarkdown,
  };
}

/**
 * Scans an Aquila 0.2.20261125 repository and builds the complete `AquilaModel`
 * including intentions, slices, capabilities, libraries, DB/NFR specs,
 * queue sprouts, and all v0.2 architectural diagnostics.
 */
export function scanRepository(targetPathOrPaths?: string | ScanPaths): AquilaModel {
  const paths: ScanPaths =
    typeof targetPathOrPaths === 'string' || targetPathOrPaths === undefined
      ? resolveScanPaths(targetPathOrPaths)
      : targetPathOrPaths;

  const diagnostics: Diagnostic[] = [];
  const pushDiag = (
    severity: DiagnosticSeverity,
    code: string,
    entity: string,
    message: string,
  ): void => {
    diagnostics.push({ severity, code, entity, message });
  };

  // 1. Optional Intentions Catalog (`aquila-intentions.md`)
  const catalogIntentions = new Map<
    string,
    { id: string; title: string; summary: string; source: 'catalog' | 'derived' }
  >();
  let intentionsVisionMarkdown = '';
  let hasIntentionsCatalog = false;

  if (paths.intentionsFile && fs.existsSync(paths.intentionsFile)) {
    hasIntentionsCatalog = true;
    const parsed = parseMarkdownFile(paths.intentionsFile);
    intentionsVisionMarkdown = stripHtmlCommentsOutsideFences(
      parsed.sections['Vision & Notes'] || parsed.body || '',
    );
    const list = Array.isArray(parsed.frontmatter.intentions) ? parsed.frontmatter.intentions : [];
    for (const rawItem of list) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      if (!item.id) continue;
      const id = String(item.id).trim();
      catalogIntentions.set(id, {
        id,
        title: item.title ? String(item.title).trim() : slugToTitle(id),
        summary: item.summary ? String(item.summary).trim() : '',
        source: 'catalog',
      });
    }
  }

  // 2. Libraries (`aquila-libraries/<lib>/aquila-library-<lib>.md`)
  const libraries: LibrarySpec[] = [];
  const libraryMap = new Map<string, LibrarySpec>();

  if (paths.librariesDir && fs.existsSync(paths.librariesDir)) {
    const entries = fs
      .readdirSync(paths.librariesDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const libName = entry.name;
      const libDir = path.join(paths.librariesDir, libName);
      const primaryMd = path.join(libDir, `aquila-library-${libName}.md`);
      const planMd = path.join(libDir, `aquila-library-${libName}-plan.md`);
      const hasPrimary = fs.existsSync(primaryMd);
      const hasPlan = fs.existsSync(planMd);
      if (!hasPrimary && !hasPlan) continue;

      const mdPath = hasPrimary ? primaryMd : planMd;
      const parsed = parseMarkdownFile(mdPath);
      const fm = parsed.frontmatter;
      const nfrMarkdown = stripHtmlCommentsOutsideFences(
        parsed.sections['Non-Functional Requirements'] || '',
      );

      const libObj: LibrarySpec = {
        library: fm.library ? String(fm.library).trim() : libName,
        folder: libName,
        filePath: toPosixRelative(paths.repoRoot, mdPath),
        summary: fm.summary ? String(fm.summary).trim() : '',
        scope: fm.scope ? String(fm.scope).trim() : 'universal',
        libraries: normalizeStringArray(fm.libraries),
        exports: normalizeStringArray(fm.exports),
        policy: normalizePolicy(fm.policy),
        activePlan: hasPlan,
        purposeMarkdown: stripHtmlCommentsOutsideFences(parsed.sections['Purpose'] || ''),
        apiMarkdown: stripHtmlCommentsOutsideFences(parsed.sections['Exposed API & Usage'] || ''),
        nfrMarkdown,
        nfrItems: parseNfrItems(nfrMarkdown),
      };

      for (const reqHeading of ['Purpose', 'Exposed API & Usage', 'Non-Functional Requirements']) {
        if (!(reqHeading in parsed.sections)) {
          pushDiag(
            'warning',
            'MISSING_HEADING',
            `library:${libObj.library}`,
            `Missing mandatory H2 heading "## ${reqHeading}".`,
          );
        }
      }
      if (libObj.summary.length > 300) {
        pushDiag(
          'warning',
          'SUMMARY_TOO_LONG',
          `library:${libObj.library}`,
          `Summary is ${libObj.summary.length} chars (limit 300).`,
        );
      }

      libraries.push(libObj);
      libraryMap.set(libObj.library, libObj);
    }
  }

  // 3. Slices & Capabilities (`aquila-slices/<slice>/aquila-slice-<slice>.md`)
  const slices: SliceNode[] = [];
  const sliceMap = new Map<string, SliceNode>();

  if (paths.slicesDir && fs.existsSync(paths.slicesDir)) {
    const entries = fs
      .readdirSync(paths.slicesDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const folderName = entry.name;
      const sliceDir = path.join(paths.slicesDir, folderName);
      const primaryMd = path.join(sliceDir, `aquila-slice-${folderName}.md`);
      const planMd = path.join(sliceDir, `aquila-slice-${folderName}-plan.md`);
      const hasPrimary = fs.existsSync(primaryMd);
      const hasPlan = fs.existsSync(planMd);

      if (!hasPrimary && !hasPlan) continue;
      const mdPath = hasPrimary ? primaryMd : planMd;
      const parsed = parseMarkdownFile(mdPath);
      const fm = parsed.frontmatter;

      const sliceName = fm.slice ? String(fm.slice).trim() : folderName;
      if (sliceName !== folderName) {
        pushDiag(
          'warning',
          'SLICE_NAME_MISMATCH',
          `slice:${sliceName}`,
          `Frontmatter slice "${sliceName}" does not match folder "${folderName}".`,
        );
      }

      const rawDbPrefix = fm.db_prefix === undefined ? null : fm.db_prefix;
      const dbPrefix =
        rawDbPrefix === null || rawDbPrefix === '' || rawDbPrefix === 'null'
          ? null
          : String(rawDbPrefix).trim();

      const rawParent = fm.parent === undefined ? null : fm.parent;
      const parent =
        rawParent === null || rawParent === '' || rawParent === 'null'
          ? null
          : String(rawParent).trim();

      const policy = normalizePolicy(fm.policy);
      const databaseMarkdown = stripHtmlCommentsOutsideFences(parsed.sections['Database'] || '');
      const nfrMarkdown = stripHtmlCommentsOutsideFences(
        parsed.sections['Non-Functional Requirements'] || '',
      );

      const capabilities: CapabilitySpec[] = [];
      const activePlanFiles: string[] = [];
      if (hasPlan) activePlanFiles.push(`aquila-slice-${folderName}-plan.md`);

      const capDir = path.join(sliceDir, 'capabilities');
      if (fs.existsSync(capDir) && fs.statSync(capDir).isDirectory()) {
        const capFiles = fs
          .readdirSync(capDir)
          .filter((f) => f.endsWith('.md'))
          .sort((a, b) => a.localeCompare(b));

        const promotedCaps = new Set(capFiles.filter((f) => !f.endsWith('-plan.md')));
        for (const capFile of capFiles) {
          if (capFile.endsWith('-plan.md')) {
            activePlanFiles.push(`capabilities/${capFile}`);
            const promotedCounterpart = capFile.replace(/-plan\.md$/, '.md');
            if (promotedCaps.has(promotedCounterpart)) continue;
          }

          const capPath = path.join(capDir, capFile);
          const capParsed = parseMarkdownFile(capPath);
          const cfm = capParsed.frontmatter;
          const slugFromFile = capFile.replace(/(-plan)?\.md$/, '');
          const capSlug = cfm.capability ? String(cfm.capability).trim() : slugFromFile;

          const capObj: CapabilitySpec = {
            capability: capSlug,
            title: cfm.title ? String(cfm.title).trim() : slugToTitle(capSlug),
            slice: cfm.slice ? String(cfm.slice).trim() : sliceName,
            summary: cfm.summary ? String(cfm.summary).trim() : '',
            intentions: normalizeStringArray(cfm.intentions),
            exports: normalizeStringArray(cfm.exports),
            calls: normalizeCalls(cfm.calls),
            isPlanOnly: capFile.endsWith('-plan.md'),
            filePath: toPosixRelative(paths.repoRoot, capPath),
            flowMarkdown: stripHtmlCommentsOutsideFences(
              capParsed.sections['Flow & Payloads'] || '',
            ),
            rulesMarkdown: stripHtmlCommentsOutsideFences(
              capParsed.sections['Rules & Edge Cases'] || '',
            ),
            interfaceMarkdown: stripHtmlCommentsOutsideFences(
              capParsed.sections['Interface & Host Glue'] || '',
            ),
          };

          for (const reqH of ['Flow & Payloads', 'Rules & Edge Cases', 'Interface & Host Glue']) {
            if (!(reqH in capParsed.sections)) {
              pushDiag(
                'warning',
                'MISSING_HEADING',
                `capability:${sliceName}/${capObj.capability}`,
                `Missing mandatory H2 heading "## ${reqH}".`,
              );
            }
          }
          if (capObj.intentions.length === 0) {
            pushDiag(
              'error',
              'MISSING_INTENTIONS',
              `capability:${sliceName}/${capObj.capability}`,
              'Capability must link to at least 1 product intention.',
            );
          }
          if (capObj.summary.length > 300) {
            pushDiag(
              'warning',
              'SUMMARY_TOO_LONG',
              `capability:${sliceName}/${capObj.capability}`,
              `Summary is ${capObj.summary.length} chars (limit 300).`,
            );
          }
          if (capObj.slice !== sliceName) {
            pushDiag(
              'error',
              'CAPABILITY_SLICE_MISMATCH',
              `capability:${sliceName}/${capObj.capability}`,
              `Capability frontmatter slice "${capObj.slice}" does not match owning slice "${sliceName}".`,
            );
          }

          capabilities.push(capObj);
        }
      }

      const aggregatedExports = Array.from(new Set(capabilities.flatMap((c) => c.exports)));
      const dbTables = parseDatabaseTables(databaseMarkdown, dbPrefix);

      const sliceObj: SliceNode = {
        slice: sliceName,
        folder: folderName,
        filePath: toPosixRelative(paths.repoRoot, mdPath),
        summary: fm.summary ? String(fm.summary).trim() : '',
        parent,
        children: normalizeStringArray(fm.children),
        calls: normalizeCalls(fm.calls),
        libraries: normalizeStringArray(fm.libraries),
        db_prefix: dbPrefix,
        policy,
        isPlanOnly: !hasPrimary && hasPlan,
        activePlans: activePlanFiles,
        exports: aggregatedExports,
        inboundCalls: [],
        capabilities,
        domainMarkdown: stripHtmlCommentsOutsideFences(parsed.sections['Domain & Intent'] || ''),
        capabilitiesMarkdown: stripHtmlCommentsOutsideFences(parsed.sections['Capabilities'] || ''),
        databaseMarkdown,
        dbTables,
        nfrMarkdown,
        nfrItems: parseNfrItems(nfrMarkdown),
        workStatus: {
          hasUpcoming: false,
          topStatus: null,
          directCount: 0,
          descendantCount: 0,
          totalActiveCount: 0,
          directOrderIds: [],
          descendantOrderIds: [],
          hasDirectPlan: activePlanFiles.length > 0,
          descendantPlanSlices: [],
        },
      };

      for (const reqH of [
        'Domain & Intent',
        'Capabilities',
        'Database',
        'Non-Functional Requirements',
      ]) {
        if (!(reqH in parsed.sections)) {
          pushDiag(
            'warning',
            'MISSING_HEADING',
            `slice:${sliceName}`,
            `Missing mandatory H2 heading "## ${reqH}".`,
          );
        }
      }
      if (!POLICY_PRESETS.includes(policy.preset as PolicyPreset)) {
        pushDiag(
          'error',
          'INVALID_POLICY_PRESET',
          `slice:${sliceName}`,
          `Invalid policy.preset "${policy.preset}".`,
        );
      }
      if (sliceObj.summary.length > 300) {
        pushDiag(
          'warning',
          'SUMMARY_TOO_LONG',
          `slice:${sliceName}`,
          `Summary is ${sliceObj.summary.length} chars (limit 300).`,
        );
      }
      if (dbPrefix !== null && !/^[a-z]{5}_$/.test(dbPrefix)) {
        pushDiag(
          'error',
          'INVALID_DB_PREFIX',
          `slice:${sliceName}`,
          `db_prefix "${dbPrefix}" does not match ^[a-z]{5}_$.`,
        );
      }
      for (const tbl of sliceObj.dbTables) {
        if (dbPrefix && !tbl.prefixMatch) {
          pushDiag(
            'warning',
            'TABLE_PREFIX_MISMATCH',
            `slice:${sliceName}`,
            `DB table "${tbl.name}" does not start with declared db_prefix "${dbPrefix}".`,
          );
        }
      }

      slices.push(sliceObj);
      sliceMap.set(sliceName, sliceObj);
    }
  }

  // 4. Deterministic Linter & Graph Enrichment (v0.2 Section 3.3)
  const dbPrefixesSeen = new Map<string, string>();

  for (const s of slices) {
    if (s.db_prefix) {
      const existingOwner = dbPrefixesSeen.get(s.db_prefix);
      if (existingOwner) {
        pushDiag(
          'error',
          'DUPLICATE_DB_PREFIX',
          `slice:${s.slice}`,
          `db_prefix "${s.db_prefix}" is also used by slice "${existingOwner}".`,
        );
      } else {
        dbPrefixesSeen.set(s.db_prefix, s.slice);
      }
    }

    if (s.parent !== null) {
      const parentSlice = sliceMap.get(s.parent);
      if (!parentSlice) {
        pushDiag(
          'error',
          'MISSING_PARENT',
          `slice:${s.slice}`,
          `Declared parent "${s.parent}" does not exist.`,
        );
      } else if (!parentSlice.children.includes(s.slice)) {
        pushDiag(
          'error',
          'ASYMMETRIC_PARENT_CHILD',
          `slice:${s.slice}`,
          `Parent "${s.parent}" does not list "${s.slice}" in its children.`,
        );
      }
    }

    for (const childName of s.children) {
      const childSlice = sliceMap.get(childName);
      if (!childSlice) {
        pushDiag(
          'error',
          'MISSING_CHILD',
          `slice:${s.slice}`,
          `Declared child "${childName}" does not exist.`,
        );
      } else if (childSlice.parent !== s.slice) {
        pushDiag(
          'error',
          'ASYMMETRIC_PARENT_CHILD',
          `slice:${s.slice}`,
          `Child "${childName}" has parent "${childSlice.parent}", expected "${s.slice}".`,
        );
      }
    }

    const visited = new Set<string>([s.slice]);
    let curParent = s.parent;
    while (curParent) {
      if (visited.has(curParent)) {
        pushDiag(
          'error',
          'HIERARCHY_CYCLE',
          `slice:${s.slice}`,
          `Circular parent hierarchy detected involving "${curParent}".`,
        );
        break;
      }
      visited.add(curParent);
      curParent = sliceMap.get(curParent)?.parent ?? null;
    }

    for (const libName of s.libraries) {
      if (!libraryMap.has(libName)) {
        pushDiag(
          'warning',
          'MISSING_LIBRARY',
          `slice:${s.slice}`,
          `Referenced library "${libName}" not found in aquila-libraries/.`,
        );
      }
    }

    const sliceCallSymbolIndex = new Map<string, Set<string>>();
    for (const call of s.calls) {
      const target = sliceMap.get(call.slice);
      let relation: NonNullable<typeof call.relation> = 'missing';
      if (call.slice === s.slice) {
        relation = 'self';
        pushDiag('error', 'SELF_CALL', `slice:${s.slice}`, 'Slice cannot declare an outbound call to itself.');
      } else if (!target) {
        relation = 'missing';
        pushDiag('error', 'MISSING_CALL_TARGET', `slice:${s.slice}`, `Calls unknown slice "${call.slice}".`);
      } else if (call.slice === s.parent) {
        relation = 'parent';
      } else if (s.children.includes(call.slice)) {
        relation = 'child';
      } else if (target.parent === s.parent) {
        relation = 'sibling';
      } else {
        relation = 'cousin';
        pushDiag(
          'error',
          'COUSIN_CALL_VIOLATION',
          `slice:${s.slice}`,
          `Illegal cousin call to "${call.slice}" (only direct parent, direct children, or siblings allowed).`,
        );
      }
      call.relation = relation;

      if (target) {
        const targetExports = new Set(target.exports);
        for (const sym of call.symbols) {
          if (targetExports.size > 0 && !targetExports.has(sym)) {
            pushDiag(
              'error',
              'UNKNOWN_IMPORTED_SYMBOL',
              `slice:${s.slice}`,
              `Imports symbol "${sym}" from "${call.slice}", which is not declared in "${call.slice}" capability exports.`,
            );
          }
        }
        target.inboundCalls.push({
          slice: s.slice,
          symbols: call.symbols,
          relation:
            relation === 'parent'
              ? 'child'
              : relation === 'child'
                ? 'parent'
                : (relation as 'sibling' | 'cousin'),
        });
      }

      if (!sliceCallSymbolIndex.has(call.slice)) {
        sliceCallSymbolIndex.set(call.slice, new Set<string>());
      }
      const symSet = sliceCallSymbolIndex.get(call.slice)!;
      for (const sym of call.symbols) symSet.add(sym);
    }

    for (const cap of s.capabilities) {
      for (const cCall of cap.calls) {
        if (!sliceCallSymbolIndex.has(cCall.slice)) {
          pushDiag(
            'error',
            'CAPABILITY_CALL_NOT_IN_SLICE',
            `capability:${s.slice}/${cap.capability}`,
            `Calls slice "${cCall.slice}", which is not declared in owning slice calls.`,
          );
        } else {
          const allowedSyms = sliceCallSymbolIndex.get(cCall.slice)!;
          for (const sym of cCall.symbols) {
            if (!allowedSyms.has(sym)) {
              pushDiag(
                'error',
                'CAPABILITY_SYMBOL_NOT_IN_SLICE',
                `capability:${s.slice}/${cap.capability}`,
                `Calls symbol "${sym}" on "${cCall.slice}", which is not listed in owning slice calls.`,
              );
            }
          }
        }
      }
    }
  }

  // 5. CPO Intentions Index (catalog + derived from capabilities)
  interface IntentionAccumulator {
    id: string;
    title: string;
    summary: string;
    source: 'catalog' | 'derived';
    slices: Map<string, string[]>;
    capabilityCount: number;
  }

  const intentionsMap = new Map<string, IntentionAccumulator>();
  for (const [id, entry] of catalogIntentions.entries()) {
    intentionsMap.set(id, { ...entry, slices: new Map(), capabilityCount: 0 });
  }

  for (const s of slices) {
    for (const cap of s.capabilities) {
      for (const intSlug of cap.intentions) {
        if (!intentionsMap.has(intSlug)) {
          if (hasIntentionsCatalog) {
            pushDiag(
              'warning',
              'UNCATALOGUED_INTENTION',
              `capability:${s.slice}/${cap.capability}`,
              `Intention "${intSlug}" is not defined in aquila-intentions.md (auto-derived).`,
            );
          }
          intentionsMap.set(intSlug, {
            id: intSlug,
            title: slugToTitle(intSlug),
            summary: 'Derived automatically from capability frontmatter.',
            source: 'derived',
            slices: new Map(),
            capabilityCount: 0,
          });
        }
        const intEntry = intentionsMap.get(intSlug)!;
        if (!intEntry.slices.has(s.slice)) intEntry.slices.set(s.slice, []);
        intEntry.slices.get(s.slice)!.push(cap.capability);
        intEntry.capabilityCount++;
      }
    }
  }

  const intentions: IntentionEntry[] = Array.from(intentionsMap.values()).map((entry) => ({
    id: entry.id,
    title: entry.title,
    summary: entry.summary,
    source: entry.source,
    capabilityCount: entry.capabilityCount,
    enablingSlices: Array.from(entry.slices.entries()).map(([sliceName, capSlugs]) => ({
      slice: sliceName,
      capabilities: capSlugs,
    })),
  }));

  // 6. Development Queue (`{in-progress,human-in-the-loop,queue,completed}/*.md`)
  const queueItems: WorkOrderItem[] = [];
  const hasQueueDir = Boolean(paths.queueDir && fs.existsSync(paths.queueDir));

  if (hasQueueDir && paths.queueDir) {
    const folders: WorkOrderStatus[] = ['in-progress', 'human-in-the-loop', 'queue', 'completed'];
    for (const status of folders) {
      const subDir = path.join(paths.queueDir, status);
      if (!fs.existsSync(subDir) || !fs.statSync(subDir).isDirectory()) continue;
      const files = fs
        .readdirSync(subDir)
        .filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md')
        .sort((a, b) => a.localeCompare(b));
      for (const f of files) {
        queueItems.push(parseWorkOrderFile(paths.repoRoot, path.join(subDir, f), status));
      }
    }
  }

  const STATUS_PRIORITY: Record<'human-in-the-loop' | 'in-progress' | 'queue' | 'plan-only', number> = {
    'human-in-the-loop': 4,
    'in-progress': 3,
    queue: 2,
    'plan-only': 1,
  };

  function getDescendantSliceNames(sliceName: string, visited = new Set<string>()): string[] {
    const out: string[] = [];
    const sl = sliceMap.get(sliceName);
    if (!sl || visited.has(sliceName)) return out;
    visited.add(sliceName);
    for (const ch of sl.children) {
      out.push(ch);
      out.push(...getDescendantSliceNames(ch, visited));
    }
    return out;
  }

  const activeQueueItems = queueItems.filter((item) => item.status !== 'completed');

  for (const s of slices) {
    const directOrders = activeQueueItems.filter((wo) => wo.targetSlices.includes(s.slice));
    const descendants = new Set(getDescendantSliceNames(s.slice));
    const descendantOrders = activeQueueItems.filter(
      (wo) =>
        !wo.targetSlices.includes(s.slice) &&
        wo.targetSlices.some((ts) => descendants.has(ts)),
    );
    const descendantPlans: string[] = [];
    for (const dName of descendants) {
      const dSl = sliceMap.get(dName);
      if (dSl && dSl.activePlans.length > 0) {
        descendantPlans.push(dName);
      }
    }

    const allRelevant = [...directOrders, ...descendantOrders];
    let topStatus: SliceNode['workStatus']['topStatus'] = null;
    for (const wo of allRelevant) {
      const st = wo.status as 'human-in-the-loop' | 'in-progress' | 'queue';
      if (!topStatus || STATUS_PRIORITY[st] > STATUS_PRIORITY[topStatus]) {
        topStatus = st;
      }
    }
    if (!topStatus && (s.activePlans.length > 0 || descendantPlans.length > 0)) {
      topStatus = 'plan-only';
    }

    s.workStatus = {
      hasUpcoming: Boolean(topStatus),
      topStatus,
      directCount: directOrders.length,
      descendantCount: descendantOrders.length,
      totalActiveCount: allRelevant.length,
      directOrderIds: directOrders.map((wo) => wo.id),
      descendantOrderIds: descendantOrders.map((wo) => wo.id),
      hasDirectPlan: s.activePlans.length > 0,
      descendantPlanSlices: descendantPlans,
    };
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  return {
    meta: {
      aquilaVersion: AQUILA_VERSION,
      repoName: path.basename(paths.repoRoot),
      scannedRoot: paths.repoRoot,
      slicesDir: paths.slicesDir,
      usedDefaultFallback: false,
      hasIntentionsCatalog,
      hasQueueDir,
      intentionsVisionMarkdown,
      generatedAt: new Date().toISOString(),
      stats: {
        intentions: intentions.length,
        slices: slices.length,
        rootSlices: slices.filter((s) => s.parent === null).length,
        capabilities: slices.reduce((acc, s) => acc + s.capabilities.length, 0),
        libraries: libraries.length,
        dbTables: slices.reduce((acc, s) => acc + s.dbTables.length, 0),
        queue: {
          total: queueItems.length,
          queue: queueItems.filter((i) => i.status === 'queue').length,
          inProgress: queueItems.filter((i) => i.status === 'in-progress').length,
          hitl: queueItems.filter((i) => i.status === 'human-in-the-loop').length,
          completed: queueItems.filter((i) => i.status === 'completed').length,
          active: activeQueueItems.length,
        },
        errors: errorCount,
        warnings: warningCount,
      },
    },
    intentions,
    slices,
    libraries,
    queue: {
      hasQueueDir,
      items: queueItems,
    },
    diagnostics,
  };
}
