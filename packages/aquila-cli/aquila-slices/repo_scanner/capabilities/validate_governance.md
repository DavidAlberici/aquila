---
capability: validate_governance
title: "Validate Aquila Governance Rules"
slice: repo_scanner
summary: "Runs deterministic v0.2 architecture validation on a target repository and formats concise CLI lint diagnostics."
intentions:
  - validate-aquila-governance
exports:
  - LintResult
  - lintRepository
  - formatDiagnosticsReport
calls: []
---

# Capability: Validate Aquila Governance Rules

## Flow & Payloads
1. `lintRepository(targetPath?: string): LintResult` invokes `scanRepository` and computes `{ ok: errors === 0, errors, warnings, diagnostics, model }`.
2. `formatDiagnosticsReport(result: LintResult): string` renders a clean, readable CLI report showing scanned root, entity counts, error/warning totals, and per-diagnostic lines (`[ERROR|WARNING] <code> (<entity>): <message>`).

## Rules & Edge Cases
- Warnings alone keep `ok: true`; any diagnostic with `severity === 'error'` sets `ok: false`.

## Interface & Host Glue
```ts
export interface LintResult {
  ok: boolean;
  errors: number;
  warnings: number;
  diagnostics: Diagnostic[];
  model: AquilaModel;
}

export function lintRepository(targetPath?: string): LintResult;
export function formatDiagnosticsReport(result: LintResult): string;
```
