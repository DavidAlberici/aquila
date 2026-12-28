# Aquila Rules — AetherGrid Enterprise Cloud

## Aquila Version
0.7.20261228 (Repo-Lite — Aquila Core + Aquila Flow `enterprise` preset in `agentic-development/aquila-flow.md`)

## 1. Project Stack Adapter
- **Stack & DB:** `monolith` (Modular Monolith — TypeScript + React SPA + Node Workers); `PostgreSQL` (strict `<5-char>_` table prefixes) + `Drizzle` + `Flyway`
- **Host Glue Layer:** `src/App.tsx` (multi-tenant routing, SSO guards, cron triggers)
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts` (`TypeScript` module boundary)
- **Purposes & Use Cases Catalog (Optional):** `aquila-purposes.md` (Day-1 bare leaf purposes; no use cases yet)
- **Personas Catalog (Optional):** `none` (adopt progressively)
- **Migrations & Tests:** `Flyway` + `Drizzle` pull; tests via `npx vitest run <target_folder>`
- **Legacy Folders:** `none`

## 2. Core Invariants
Follows `protocol/aquila-rules-repo-lite.md` (`0.7.20261228`): flat folders with YAML frontmatter + mandatory H2 skeletons, the unified `own_capabilities` rule, strict black-box family boundaries, and per-box `policy` governance (compliance- and identity-critical boxes are `locked`).

## 3. Canonical Context Layers (`aquila-read`)
`product` · `personas` · `architecture` (default) · `box:<name>` — loaded via `read-context.mjs --layer <layer>` and verified via `layer-guard.mjs --verify-git`. Optional Aquila Flow orchestration lives in `agentic-development/aquila-flow.md`.
