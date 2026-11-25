// @aquila-slice repo_scanner
// @aquila-capability validate_governance

import type { AquilaModel, Diagnostic } from '../../aquila-libraries/aquila_schema/index.js';
import { scanRepository } from './scan_repository.js';

export interface LintResult {
  ok: boolean;
  errors: number;
  warnings: number;
  diagnostics: Diagnostic[];
  model: AquilaModel;
}

/**
 * Runs deterministic Aquila 0.2.20261125 governance validation on a target repository.
 * Warnings alone keep `ok: true`; any diagnostic with `severity === 'error'` sets `ok: false`.
 */
export function lintRepository(targetPath?: string): LintResult {
  const model = scanRepository(targetPath);
  const errors = model.meta.stats.errors;
  const warnings = model.meta.stats.warnings;

  return {
    ok: errors === 0,
    errors,
    warnings,
    diagnostics: model.diagnostics,
    model,
  };
}

/**
 * Formats a concise, readable CLI diagnostics report for a `LintResult`.
 */
export function formatDiagnosticsReport(result: LintResult): string {
  const { meta } = result.model;
  const st = meta.stats;
  const statusLabel = result.ok ? 'PASS' : 'FAIL';

  const lines: string[] = [
    `Aquila Lint (v${meta.aquilaVersion}): ${statusLabel}`,
    `  Scanned:   ${meta.scannedRoot}`,
    `  Entities:  ${st.intentions} intentions | ${st.slices} slices (${st.rootSlices} root) | ${st.capabilities} capabilities | ${st.libraries} libraries | ${st.dbTables} DB tables`,
    `  Results:   ${result.errors} error(s), ${result.warnings} warning(s)`,
  ];

  if (result.diagnostics.length === 0) {
    lines.push('  No governance issues found.');
  } else {
    lines.push('');
    for (const d of result.diagnostics) {
      lines.push(`  [${d.severity.toUpperCase()}] ${d.code} (${d.entity}): ${d.message}`);
    }
  }

  return lines.join('\n');
}
