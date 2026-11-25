// @aquila-slice repo_scanner

import fs from 'node:fs';
import type {
  CallReference,
  DbColumnSpec,
  DbTableSpec,
  NfrItem,
  PolicyConfig,
  PolicyPreset,
} from '../../aquila-libraries/aquila_schema/index.js';
import { parseYaml, type YamlObject } from './yaml-parser.js';

export interface ParsedMarkdownFile {
  raw: string;
  hasFrontmatter: boolean;
  frontmatter: YamlObject;
  body: string;
  sections: Record<string, string>;
  sectionOrder: string[];
}

/**
 * Reads a Markdown file, parses optional YAML frontmatter, and splits content by H2 headings
 * while ignoring headings inside fenced code blocks.
 */
export function parseMarkdownFile(filePath: string): ParsedMarkdownFile {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let frontmatter: YamlObject = {};
  let hasFrontmatter = false;
  let body = raw;

  const fmMatch = raw.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (fmMatch) {
    hasFrontmatter = true;
    frontmatter = parseYaml(fmMatch[1]);
    body = raw.slice(fmMatch[0].length);
  }

  const sections: Record<string, string> = {};
  const sectionOrder: string[] = [];
  let currentHeading = '__preamble__';
  let buffer: string[] = [];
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
        sectionOrder.push(currentHeading);
        buffer = [];
        continue;
      }
    }
    buffer.push(line);
  }
  sections[currentHeading] = buffer.join('\n').trim();

  return { raw, hasFrontmatter, frontmatter, body: body.trim(), sections, sectionOrder };
}

/**
 * Strips HTML comments outside fenced code blocks.
 */
export function stripHtmlCommentsOutsideFences(md: string): string {
  if (!md) return '';
  const parts = md.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  return parts
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/<!--[\s\S]*?-->/g, '')))
    .join('')
    .trim();
}

function cleanInlineCode(text: string): string {
  return String(text || '').trim().replace(/^`+|`+$/g, '').trim();
}

/**
 * Extracts structured DB tables & columns from flexible `## Database` Markdown:
 *   1. `### table_name` + Markdown table
 *   2. SQL `CREATE TABLE ...` inside fenced code blocks or prose
 *   3. `### table_name` + bulleted column definitions (`- \`col\` (\`type\`, constraints) — desc`)
 */
export function parseDatabaseTables(rawMd: string, dbPrefix: string | null): DbTableSpec[] {
  const md = stripHtmlCommentsOutsideFences(rawMd);
  if (!md || /^none\b/i.test(md.trim())) return [];

  const tables: DbTableSpec[] = [];
  const seenNames = new Set<string>();

  function registerTable(name: string, description: string, columns: DbColumnSpec[]): void {
    const cleanName = cleanInlineCode(name).replace(/^[`"[]|[`"\]]$/g, '').trim();
    if (!cleanName || seenNames.has(cleanName.toLowerCase())) return;
    seenNames.add(cleanName.toLowerCase());
    tables.push({
      name: cleanName,
      description: (description || '').trim(),
      prefixMatch: dbPrefix ? cleanName.startsWith(dbPrefix) : true,
      columns,
    });
  }

  // Pass A: Split by H3/H4 headings (### `table_name` or ### table_name)
  const lines = md.split('\n');
  const blocks: Array<{ heading: string; lines: string[] }> = [];
  let cur: { heading: string; lines: string[] } | null = null;
  let inFence = false;

  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) inFence = !inFence;
    if (!inFence) {
      const heading = line.match(/^#{3,4}\s+(.+?)\s*$/);
      if (heading) {
        if (cur) blocks.push(cur);
        cur = { heading: heading[1].trim(), lines: [] };
        continue;
      }
    }
    if (cur) cur.lines.push(line);
  }
  if (cur) blocks.push(cur);

  for (const blk of blocks) {
    const backtickMatch = blk.heading.match(/`([a-zA-Z0-9_.-]+)`/);
    const plainMatch = blk.heading.match(/^([a-zA-Z0-9_.-]+)/);
    const tableName = backtickMatch ? backtickMatch[1] : plainMatch ? plainMatch[1] : blk.heading;

    const descLines: string[] = [];
    const columns: DbColumnSpec[] = [];

    let i = 0;
    while (i < blk.lines.length) {
      const l = blk.lines[i].trim();
      // Detect Markdown table header + separator
      if (
        l.includes('|') &&
        i + 1 < blk.lines.length &&
        /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(blk.lines[i + 1])
      ) {
        const parseRow = (row: string): string[] =>
          row
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());

        const headers = parseRow(blk.lines[i]).map((h) => h.toLowerCase());
        const idxCol = headers.findIndex((h) => /col|field|name|key/.test(h));
        const idxType = headers.findIndex((h) => /type|data/.test(h));
        const idxCons = headers.findIndex((h) => /constraint|key|null|attr|index/.test(h));
        const idxDesc = headers.findIndex((h) => /desc|note|purpose|comment|detail/.test(h));

        i += 2;
        while (i < blk.lines.length && blk.lines[i].trim().includes('|') && !/^\s*$/.test(blk.lines[i])) {
          const cells = parseRow(blk.lines[i]);
          if (cells.length >= 2) {
            const colName = cleanInlineCode(cells[idxCol >= 0 ? idxCol : 0]);
            const colType = cleanInlineCode(cells[idxType >= 0 ? idxType : 1]);
            const colCons = idxCons >= 0 ? cleanInlineCode(cells[idxCons] || '') : '';
            const colDesc =
              idxDesc >= 0
                ? cells[idxDesc] || ''
                : cells.length >= 4 && idxCons === -1
                  ? cells[3]
                  : cells.length === 3 && idxCons === -1
                    ? cells[2]
                    : '';
            if (colName) {
              columns.push({ name: colName, type: colType, constraints: colCons, description: colDesc });
            }
          }
          i++;
        }
        continue;
      }

      // Detect bulleted column definitions: - `col_name` (`type`, PK, NOT NULL) — Description
      const bulletMatch = l.match(/^[-*]\s+`([^`]+)`\s*(?:\(([^)]+)\))?\s*(?:[:—–-]\s*(.*))?$/);
      if (bulletMatch) {
        const metaParts = (bulletMatch[2] || '')
          .split(',')
          .map((s) => cleanInlineCode(s))
          .filter(Boolean);
        columns.push({
          name: bulletMatch[1].trim(),
          type: metaParts[0] || '',
          constraints: metaParts.slice(1).join(', '),
          description: (bulletMatch[3] || '').trim(),
        });
        i++;
        continue;
      }

      if (columns.length === 0 && l && !l.startsWith('```') && !l.startsWith('~~~')) {
        descLines.push(l);
      }
      i++;
    }

    if (columns.length > 0) {
      registerTable(tableName, descLines.join(' '), columns);
    }
  }

  // Pass B: SQL CREATE TABLE blocks anywhere in `## Database`
  const sqlRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:[a-zA-Z0-9_"`]+\.)?([a-zA-Z0-9_"`]+)\s*\(([\s\S]*?)\)\s*;/gi;
  let sqlMatch: RegExpExecArray | null;
  while ((sqlMatch = sqlRegex.exec(md)) !== null) {
    const tName = sqlMatch[1].replace(/["`]/g, '');
    const bodyText = sqlMatch[2];
    const columns: DbColumnSpec[] = [];
    for (const rawLine of bodyText.split('\n')) {
      const commentSplit = rawLine.split('--');
      const def = commentSplit[0].trim().replace(/,\s*$/, '');
      const comment = commentSplit.slice(1).join('--').trim();
      if (!def) continue;
      if (/^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT|INDEX|KEY)\b/i.test(def)) continue;
      const colMatch = def.match(/^["`]?([a-zA-Z0-9_]+)["`]?\s+([a-zA-Z0-9_]+(?:\s*\([^)]+\))?)\s*(.*)$/);
      if (colMatch) {
        columns.push({
          name: colMatch[1],
          type: colMatch[2],
          constraints: colMatch[3].trim(),
          description: comment,
        });
      }
    }
    if (columns.length > 0) {
      registerTable(tName, 'Parsed from SQL DDL', columns);
    }
  }

  return tables;
}

/**
 * Extracts structured NFR items when written as `- **Category:** details`.
 */
export function parseNfrItems(rawMd: string): NfrItem[] {
  const md = stripHtmlCommentsOutsideFences(rawMd);
  if (!md || /^none\b/i.test(md.trim())) return [];

  const items: NfrItem[] = [];
  for (const line of md.split('\n')) {
    const match = line.match(/^\s*[-*]\s+\*\*([^*]+?):?\*\*:?\s*(.+)$/);
    if (match) {
      items.push({
        category: match[1].replace(/:$/, '').trim(),
        text: match[2].trim(),
      });
    }
  }
  return items;
}

export function slugToTitle(slug: string): string {
  return String(slug || '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function normalizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((v) => (v === null || v === undefined ? '' : String(v).trim()))
    .filter(Boolean);
}

export function normalizeCalls(val: unknown): CallReference[] {
  if (!Array.isArray(val)) return [];
  const result: CallReference[] = [];
  for (const entry of val) {
    if (!entry) continue;
    if (typeof entry === 'string') {
      const trimmed = entry.trim();
      if (trimmed) result.push({ slice: trimmed, symbols: [] });
    } else if (typeof entry === 'object' && 'slice' in entry && entry.slice) {
      const rec = entry as Record<string, unknown>;
      result.push({
        slice: String(rec.slice).trim(),
        symbols: normalizeStringArray(rec.symbols),
      });
    }
  }
  return result;
}

export function normalizePolicy(val: unknown): PolicyConfig {
  if (!val || typeof val !== 'object' || Array.isArray(val)) {
    return { preset: 'fully-automated', instructions: [] };
  }
  const rec = val as Record<string, unknown>;
  const rawPreset = rec.preset ? String(rec.preset).trim() : 'fully-automated';
  return {
    preset: rawPreset as PolicyPreset,
    instructions: normalizeStringArray(rec.instructions),
  };
}
