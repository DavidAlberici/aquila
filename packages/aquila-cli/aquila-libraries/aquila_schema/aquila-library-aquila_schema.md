---
library: aquila_schema
summary: "Pure TypeScript types and constants for the Aquila 0.2.20261125 repository model, queue snapshot, diagnostics, and canvas layout positions."
scope: universal
libraries: []
exports:
  - AQUILA_VERSION
  - POLICY_PRESETS
  - PolicyPreset
  - PolicyConfig
  - CallReference
  - InboundCallReference
  - DbColumnSpec
  - DbTableSpec
  - NfrItem
  - CapabilitySpec
  - SliceWorkStatus
  - SliceNode
  - LibrarySpec
  - IntentionEntry
  - WorkOrderStatus
  - WorkOrderGateTag
  - WorkOrderItem
  - QueueSnapshot
  - DiagnosticSeverity
  - Diagnostic
  - RepoStats
  - RepoMeta
  - AquilaModel
  - NodePosition
  - LayoutPositions
  - ConnectionTier
policy:
  preset: fully-automated
  instructions:
    - "Keep strictly pure TypeScript types and constants with zero business logic, zero React imports, and zero Node.js imports."
---

# Aquila Library: `aquila_schema`

## Purpose
Shared canonical data contract bridging the Node.js `repo_scanner` slice and browser/Next.js React UI slices without creating slice-to-slice coupling.

## Exposed API & Usage
- `AQUILA_VERSION = '0.2.20261125'`
- `POLICY_PRESETS = ['fully-automated', 'migration-gated', 'plan-gated', 'locked'] as const`
- `ConnectionTier = 1 | 2 | 3`
- `WorkOrderStatus = 'queue' | 'in-progress' | 'human-in-the-loop' | 'completed'`
- `WorkOrderGateTag = 'APPROVAL_NEEDED' | 'ERROR' | null`
- `AquilaModel`: `{ meta: RepoMeta; intentions: IntentionEntry[]; slices: SliceNode[]; libraries: LibrarySpec[]; queue: QueueSnapshot; diagnostics: Diagnostic[] }` matching the structure established in `agentic-development/temporal/visualizer-poc/scan.mjs`.
- `LayoutPositions`: `Record<string, Record<string, NodePosition>>` keyed by canvas scope (`"root"` or `"parent:<slice_name>"`), mapping slice names to `{ x: number; y: number }`.

Import from `aquila-libraries/aquila_schema/index.ts`.

## Non-Functional Requirements
- **Runtime Portability:** Must compile cleanly for both Node.js ESM and browser/Next.js bundles with zero runtime dependencies.
- **Zero Business Logic:** Contains only type declarations and immutable protocol constants.
