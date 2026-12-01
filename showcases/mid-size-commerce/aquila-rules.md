# Aquila Rules — NovaCart Commerce Platform

## 1. Project Stack Adapter
- **Architecture Mode:** `monolith` (Next.js App Router + TypeScript API routes + background workers)
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer:** `src/App.tsx` (routing, auth guards, layout shells, webhook entrypoints)
- **Database & Migration Tooling:** `PostgreSQL` (strict `<5-char>_` table prefixes per slice) + `Drizzle ORM` + `Flyway`
- **Test Command:** `npx vitest run <target_folder>`
- **Aquila Version:** `0.4.2026113002`
