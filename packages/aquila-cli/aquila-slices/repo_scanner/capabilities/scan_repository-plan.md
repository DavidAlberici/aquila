---
capability: scan_repository
title: "Scan Aquila Repository Model"
slice: repo_scanner
summary: "Resolves Aquila repository paths and parses intentions, slices, capabilities, libraries, DB/NFR specs, queue work orders, sprouts, and v0.2 diagnostics."
intentions:
  - explore-product-intentions
  - navigate-architecture-and-governance
  - track-upcoming-agentic-work
  - validate-aquila-governance
exports:
  - ScanPaths
  - resolveScanPaths
  - scanRepository
calls: []
---

# Capability: Scan Aquila Repository Model

## Flow & Payloads
1. `resolveScanPaths(targetPath?: string): ScanPaths` resolves `repoRoot`, `slicesDir`, `librariesDir`, `intentionsFile`, and `queueDir`. Defaults to `process.cwd()`. Supports pointing at either a repo root containing `aquila-slices/` or an `aquila-slices/` folder directly. Walks up to 3 parent directories to locate `agentic-development/development-queue/` (or `development-queue/`) when scanning a sub-package inside a monorepo.
2. `scanRepository(targetPathOrPaths?: string | ScanPaths): AquilaModel` parses:
   - Optional `aquila-intentions.md` catalog + vision markdown.
   - `aquila-libraries/<lib>/aquila-library-<lib>.md` (and detects `-plan.md`).
   - `aquila-slices/<slice>/aquila-slice-<slice>.md` (or `-plan.md` when not yet promoted) and `capabilities/*.md`, extracting `## Database` tables/columns (Markdown tables, bullet defs, SQL DDL) and `## Non-Functional Requirements` items.
   - All v0.2 lint checks (`MISSING_HEADING`, `SUMMARY_TOO_LONG`, `SLICE_NAME_MISMATCH`, `INVALID_POLICY_PRESET`, `INVALID_DB_PREFIX`, `TABLE_PREFIX_MISMATCH`, `DUPLICATE_DB_PREFIX`, `MISSING_PARENT`, `MISSING_CHILD`, `ASYMMETRIC_PARENT_CHILD`, `HIERARCHY_CYCLE`, `MISSING_LIBRARY`, `SELF_CALL`, `MISSING_CALL_TARGET`, `COUSIN_CALL_VIOLATION`, `UNKNOWN_IMPORTED_SYMBOL`, `CAPABILITY_CALL_NOT_IN_SLICE`, `CAPABILITY_SYMBOL_NOT_IN_SLICE`, `MISSING_INTENTIONS`, `CAPABILITY_SLICE_MISMATCH`, `UNCATALOGUED_INTENTION`).
   - `development-queue/{in-progress,human-in-the-loop,queue,completed}/*.md` work orders and enriches each slice with `workStatus` (`hasUpcoming`, `topStatus`, direct & descendant order counts/IDs, direct & descendant active `-plan.md` locks).

## Rules & Edge Cases
- Ignore `*-plan.md` capability files when their promoted `.md` counterpart already exists (still record them in `activePlans`).
- Handle missing `aquila-intentions.md`, missing `aquila-libraries/`, empty `aquila-slices/`, or missing `development-queue/` gracefully without throwing.
- Normalize Windows backslashes to forward slashes in emitted relative `filePath` values.

## Interface & Host Glue
```ts
export interface ScanPaths {
  repoRoot: string;
  slicesDir: string;
  librariesDir: string | null;
  intentionsFile: string | null;
  queueDir: string | null;
}

export function resolveScanPaths(targetPath?: string): ScanPaths;
export function scanRepository(targetPathOrPaths?: string | ScanPaths): AquilaModel;
```
