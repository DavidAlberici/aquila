// @aquila-slice repo_scanner
// @aquila-capability manage_canvas_layout

import fs from 'node:fs';
import path from 'node:path';
import type { LayoutPositions, NodePosition } from '../../aquila-libraries/aquila_schema/index.js';

const LAYOUT_FILE_NAME = '.aquila-layout.json';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidNodePosition(value: unknown): value is NodePosition {
  if (!isPlainObject(value)) return false;
  return (
    typeof value.x === 'number' &&
    Number.isFinite(value.x) &&
    typeof value.y === 'number' &&
    Number.isFinite(value.y)
  );
}

function sanitizeLayoutPositions(raw: unknown): LayoutPositions {
  if (!isPlainObject(raw)) return {};

  const sanitized: LayoutPositions = {};
  for (const [scopeKey, rawScope] of Object.entries(raw)) {
    if (!isPlainObject(rawScope)) continue;

    const cleanScope: Record<string, NodePosition> = {};
    for (const [sliceName, rawPos] of Object.entries(rawScope)) {
      if (!isValidNodePosition(rawPos)) continue;
      const rx = Math.round(rawPos.x) || 0;
      const ry = Math.round(rawPos.y) || 0;
      cleanScope[sliceName] = { x: rx, y: ry };
    }

    if (Object.keys(cleanScope).length > 0) {
      sanitized[scopeKey] = cleanScope;
    }
  }
  return sanitized;
}

/**
 * Reads `<repoRoot>/.aquila-layout.json`, validates shape
 * (`scopeKey -> sliceName -> { x: finite number, y: finite number }`),
 * and falls back safely to `{}` if missing or malformed.
 */
export function readLayoutPositions(repoRoot: string): LayoutPositions {
  const layoutPath = path.join(path.resolve(repoRoot), LAYOUT_FILE_NAME);
  if (!fs.existsSync(layoutPath)) return {};

  try {
    const raw = fs.readFileSync(layoutPath, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return {};

    const validated: LayoutPositions = {};
    for (const [scopeKey, rawScope] of Object.entries(parsed)) {
      if (!isPlainObject(rawScope)) continue;
      const cleanScope: Record<string, NodePosition> = {};
      for (const [sliceName, rawPos] of Object.entries(rawScope)) {
        if (!isValidNodePosition(rawPos)) continue;
        cleanScope[sliceName] = { x: rawPos.x, y: rawPos.y };
      }
      if (Object.keys(cleanScope).length > 0) {
        validated[scopeKey] = cleanScope;
      }
    }
    return validated;
  } catch {
    return {};
  }
}

/**
 * Sanitizes coordinates (stripping non-finite values and rounding finite numbers)
 * and atomically writes formatted JSON (2-space indent + trailing newline)
 * to `<repoRoot>/.aquila-layout.json`.
 */
export function writeLayoutPositions(repoRoot: string, positions: LayoutPositions): void {
  const resolvedRoot = path.resolve(repoRoot);
  fs.mkdirSync(resolvedRoot, { recursive: true });

  const sanitized = sanitizeLayoutPositions(positions);
  const content = JSON.stringify(sanitized, null, 2) + '\n';

  const targetPath = path.join(resolvedRoot, LAYOUT_FILE_NAME);
  const tmpPath = path.join(
    resolvedRoot,
    `${LAYOUT_FILE_NAME}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`,
  );

  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, targetPath);
  } finally {
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup failure after rename or write error
      }
    }
  }
}
