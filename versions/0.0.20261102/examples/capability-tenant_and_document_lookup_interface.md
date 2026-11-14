# Capability Plan: Tenant & Document Lookup Interface for Sibling Slices

- **Parent Slice:** `aquila-slice-tenant_manager.md`
- **Capability:** `2.5. Tenant & document lookup interface for sibling slices`
- **5-Letter DB Prefix:** `teman_`

---

## 1. Capability Flow & Payload
- Exposes two backend lookup functions from `aquila-slices/tenant_manager/index.ts` so sibling slices (`tenant_prequalification`) can fetch tenants one by one and documents one by one without accessing `teman_` tables directly:
  1. `getTenantBasicInfoById(tenantId: string): Promise<TenantBasicInfoDto | null>`
     - Queries `teman_tenants` by `registration_id = tenantId`.
     - Returns `{ registrationId: string, name: string, firstLastname: string, secondLastname: string, email: string } | null`.
  2. `getTenantDocumentById(documentId: string): Promise<TenantDocumentPayloadDto | null>`
     - Queries `teman_documents` by `id = documentId`.
     - Returns `{ id: string, userId: string, fileName: string, mimeType: string, fileContent: string, title: string | null, description: string | null, createdAt: string } | null`.

---

## 2. Database Schema (`teman_`)
No new tables or schema changes required; reads from existing `teman_tenants` and `teman_documents` tables.

---

## 3. Next.js Glue Layer Integration (Orchestrator Scope in Phase 3)
- **Exposed Slice Exports (`aquila-slices/tenant_manager/index.ts`):**
  - `getTenantBasicInfoById`
  - `getTenantDocumentById`
- Imported by `aquila-slices/tenant_prequalification` in accordance with `aquila-rules.md` Rule 22 & 24 (sibling slices sharing `Parent: null`).
