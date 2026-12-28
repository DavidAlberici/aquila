# Aquila Rules — NovaCart Commerce Platform

## Aquila Version
0.7.20261228 (Repo-Lite — Aquila Core + Aquila Flow `solo-business` preset in `agentic-development/aquila-flow.md`)

## 1. Project Stack Adapter
- **Stack & DB:** `monolith` (Next.js App Router + TypeScript API routes + background workers); `PostgreSQL` (strict `<5-char>_` table prefixes per slice) + `Drizzle ORM` + `Flyway`
- **Host Glue Layer:** `src/App.tsx` (routing, auth guards, layout shells, webhook entrypoints)
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts` (`TypeScript` module boundary)
- **Purposes & Use Cases Catalog (Optional):** `aquila-purposes.md` (3 actors, 9 use cases)
- **Personas Catalog (Optional):** `aquila-personas/` (`guest-shopper`, `store-merch-admin`, `finance-auditor`)
- **Migrations & Tests:** `Flyway` + `Drizzle` pull; tests via `npx vitest run <target_folder>`
- **Legacy Folders:** `none`

## 2. Core Invariants
Follows `protocol/aquila-rules-repo-lite.md` (`0.7.20261228`): flat folders with YAML frontmatter + mandatory H2 skeletons, the unified `own_capabilities` rule, strict black-box family boundaries, and per-box `policy` governance.

## 3. Canonical Context Layers (`aquila-read`)
`product` · `personas` · `architecture` (default) · `box:<name>` — loaded via `read-context.mjs --layer <layer>` and verified via `layer-guard.mjs --verify-git`. Optional Aquila Flow orchestration lives in `agentic-development/aquila-flow.md`.
