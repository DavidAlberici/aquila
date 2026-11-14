# Aquila Slice: `tenant_manager`

## Metadata
- **Slice Name:** `tenant_manager`
- **Parent:** `null`
- **5-Letter DB Prefix:** `teman_`
- **Libraries Used:** `null`

## 1. Domain & Semantic Intent
The `tenant_manager` vertical slice governs end-to-end tenant lifecycle management, including public multi-step tenant onboarding, team-panel tenant registry and filtering, tenant detail views with CRM comment notekeeping, property interest viewing, tenant document management (upload, list, download, and deletion), embedded tenant prequalification panel integration via `tenant_prequalification`'s public component interface, and backend interface methods for sibling slices (such as `tenant_prequalification`) to fetch basic tenant identity and individual uploaded documents by ID.

## 2. Capabilities

### 2.1. Document uploading from team-panel
A dedicated standalone page is provided to allow `team-panel` users to upload documents attached to a specific tenant. This page is hidden from the sidebar navigation and is reached by clicking an "Upload Document" button on the Tenant Details page, which passes the tenant's ID and full name. On upload, the user can provide an optional document `title` and an optional document `description`. Only `team-panel` users can see and access the page.

#### Other Requirements
- Do NOT ask the team member to type the tenant's ID. Instead, keep the tenant ID hidden in state/props and display a **non-modifiable (read-only) field showing the Tenant's Name** so the user clearly sees who they are uploading a document for (plus a "Back to Tenant Details" button).
- Documents cannot be previewed on the upload form, just uploaded alongside the 2 optional input fields (`title` and `description`).
- Only allow `.pdf` and image file extensions.

#### Interface Summary
1. `TenantDocumentUploadPage`: Standalone page used by `team-panel` users to upload a document for a pre-selected tenant (showing the tenant's name as read-only), directly imported by Next.js glue code.

---

### 2.2. Public tenant onboarding
Public multi-step registration wizard allowing prospective tenants to onboard (selecting city, savings, income, Idealista property URLs, personal details, and contact info), persisting progress at each step into `teman_tenants`. Upon completing registration, the slice dispatches: (1) a new-user notification email to a `string[]` of team member emails configured via environment variable, and (2) when welcome emails are enabled via environment variable (`WELCOME_EMAIL_ENABLED`), either a special **Document-Request Welcome Email** (if `DOCUMENT_WELCOME_EMAIL_ENABLED` is enabled and the tenant meets the hardcoded Madrid / 1500+ income / 5000+ savings criteria) or the standard **Waitlist Welcome Email**. Accessible publicly on the tenant onboarding route.

#### Other Requirements
- Preserve the exact existing multi-step behavior and fields from legacy `slices/tenant`, adapted cleanly to Aquila rules and writing to `teman_tenants` (while also dual-writing or keeping `tenant_in_registration` synced if needed for legacy FK compatibility, or migrating existing rows from `tenant_in_registration` into `teman_tenants` without dropping `tenant_in_registration`).
- Team member recipient emails for the new-user registration notification are configured via environment variable (`TEAM_NOTIFICATION_EMAILS`, parsed into a `string[]`).
- One environment variable (`WELCOME_EMAIL_ENABLED`) controls whether welcome emails are sent at all, and a second environment variable (`DOCUMENT_WELCOME_EMAIL_ENABLED`, disabled in all environments initially) controls whether qualifying users (`Madrid`, `1500+` income, `5000+` savings) receive the Document-Request Welcome Email instead of the standard Waitlist Welcome Email.

#### Interface Summary
1. `TenantOnboardingFeature`: Public multi-step tenant onboarding component directly imported by Next.js glue code on `/registro`.

---

### 2.3. Registered tenants list & filtering from team-panel
A page for `team-panel` users displaying all registered/onboarding tenants from `teman_tenants` (name, email, phone, current step, sortable `last_contacted`, and creation date) with client-side email search filtering and row navigation to the tenant's detail view. Only `team-panel` users can access the page.

#### Other Requirements
- Supports client-side filtering by email and tri-state sorting by `last_contacted` (`desc`, `asc`, default by `created_at` desc).
- Clicking any row navigates to `/panel-equipo/inquilinos-registrados/[tenantId]`.

#### Interface Summary
1. `TenantListPage`: Standalone page for `team-panel` users to list, sort, and filter tenants from `teman_tenants`, directly imported by Next.js glue code.

---

### 2.4. Tenant details, CRM comments, document management & embedded prequalification panel from team-panel
A comprehensive detail page for `team-panel` users to view a specific tenant's profile (`teman_tenants`), update `last_contacted`, view and add chronological CRM comments (`teman_comments`), manage linked candidate property interests, view/manage the tenant's uploaded documents (`teman_documents`), and trigger/inspect tenant prequalifications via the embedded `TenantPrequalificationPanel` component from `@/aquila-slices/tenant_prequalification`. Only `team-panel` users can access the page.

#### Other Requirements
- Include a dedicated **Documents section** on the Tenant Details page with a clean, intuitive UI that:
  1. Lists all documents uploaded for this tenant from `teman_documents` (showing title, description, filename, upload date, and uploader).
  2. Allows **downloading** any uploaded document directly.
  3. Allows **deleting** any uploaded document (with confirmation) and refreshes the list.
  4. Provides an **"Upload Document" button** that navigates to the dedicated `TenantDocumentUploadPage` passing the tenant's ID and full name.
- Embed `<TenantPrequalificationPanel />` imported solely from the public interface of `@/aquila-slices/tenant_prequalification`, passing `tenants={[{ tenantId, tenantName, documentIds, documents }]}` derived from the loaded tenant profile (with null-safe full name construction) and document list. `tenant_manager` remains 100% agnostic of prequalification state, actions, or `tepre_` database tables.

#### Interface Summary
1. `TenantDetailPage`: Standalone page for `team-panel` users to view tenant details, CRM comments, property interests, the tenant's uploaded documents (with download, delete, and upload navigation), and the embedded `TenantPrequalificationPanel`, directly imported by Next.js glue code.

---

### 2.5. Tenant & document lookup interface for sibling slices
Exposes read-only backend functions allowing sibling slices (such as `tenant_prequalification`) to fetch a single tenant's basic identity (`name`, `firstLastname`, `secondLastname`, `email`) by `tenantId` and a single uploaded document (`id`, `userId`, `fileName`, `mimeType`, `fileContent`) by `documentId`, preserving strict database encapsulation (`teman_` tables are never queried outside `tenant_manager`).

#### Other Requirements
- Only returns basic tenant info (`registrationId`, `name`, `firstLastname`, `secondLastname`, `email`) and individual document payload (`id`, `userId`, `fileName`, `mimeType`, `fileContent`, `title`, `description`, `createdAt`).

#### Interface Summary
1. `getTenantBasicInfoById`: Backend function returning `{ registrationId, name, firstLastname, secondLastname, email } | null` for a given `tenantId`.
2. `getTenantDocumentById`: Backend function returning `{ id, userId, fileName, mimeType, fileContent, title, description, createdAt } | null` for a given `documentId`.
