# Aquila Rules — AetherGrid Enterprise Cloud

## 1. Project Stack Adapter
- **Architecture Mode:** `monolith` (Modular Monolith — TypeScript + React SPA + Node Workers)
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer:** `src/App.tsx` (multi-tenant routing, SSO guards, cron triggers)
- **Database & Migration Tooling:** `PostgreSQL` (strict `<5-char>_` table prefixes) + `Drizzle` + `Flyway`
- **Test Command:** `npx vitest run <target_folder>`
- **Aquila Version:** `0.4.2026113002`
