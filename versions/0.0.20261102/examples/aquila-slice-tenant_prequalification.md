# Aquila Slice: `tenant_prequalification`

## Metadata
- **Slice Name:** `tenant_prequalification`
- **Parent:** `null`
- **5-Letter DB Prefix:** `tepre_`
- **Libraries Used:** `null`

## 1. Domain & Semantic Intent
The `tenant_prequalification` vertical slice governs asynchronous tenant prequalification (underwriting) for single applicants or couples (up to 2 tenants). It queues incoming prequalification requests, processes pending requests in 10-minute batches by retrieving tenant profiles and documents via the `tenant_manager` slice interface, runs a sequential AI document classification and extraction state machine (using the Vercel AI SDK with OpenAI, strict Zod schemas, and a versioned document extraction cache in `tepre_processed_documents` to avoid redundant OpenAI calls across runs) to locate a valid non-expired DNI/NIF and a recent (< 3 months) payroll per tenant, validates identity and credit scoring against the Incofisa (`mock-incofisa`) REST API alongside a 35% net-income maximum rent calculation, persists an immutable execution record, and exposes both a single-ID result box component and a self-contained embeddable panel component (`TenantPrequalificationPanel`) for triggering and inspecting paginated prequalification history per tenant.

## 2. Capabilities

### 2.1. Asynchronous tenant prequalification workflow, mock-incofisa scoring & result box
Exposes an asynchronous backend interface to accept prequalification requests containing 1 or at most 2 tenants (a couple) and their respective document IDs, immediately returning a confirmation and a generated `prequalificationId` (UUID). Pending requests are processed once every 10 minutes: for each tenant, the slice fetches tenant details (`name`, `firstLastname`, `secondLastname`, `email`) and documents one by one from `tenant_manager`, feeds documents sequentially into a state machine using OpenAI via the Vercel AI SDK (`ai` + `zod`) with small-to-mid model fallback until both a valid DNI/NIF and a recent (< 3 months) matching payroll are extracted (ignoring remaining documents for that tenant once both are found), computes the maximum desired monthly rent (35% of total combined net monthly income), validates DNI identity and retrieves a 1–100 score from the `mock-incofisa` REST API, and stores the final immutable execution result in `tepre_executions`. Also exposes a UI box component that accepts `prequalificationId` and renders either the failure reason or the approved score and maximum monthly rent.

#### Other Requirements
- Must accept at least 1 and at most 2 tenants per prequalification request; requests with 0 or >2 tenants are rejected immediately.
- Processes queued prequalification requests on a 10-minute cadence (enforcing a 10-minute batch window / scheduler cooldown, while also exposing the batch processor for cron/route triggers).
- All LLM calls MUST use the Vercel AI SDK (`ai` + `@ai-sdk/openai`) and `zod` (`generateObject` or `generateText` with `Output.object({ schema })`), relying strictly on native schema enforcement rather than prompt-based JSON parsing, using `OPENAI_API_KEY` from environment variables.
- Document state machine per tenant must be strictly sequential:
  1. Classify each document with a small model (`gpt-4o-mini`) as `DNI_NIF`, `PAYROLL`, or `OTHER`, extracting the document date (`YYYY-MM-DD` expiration date for `DNI_NIF` or settlement/period date for `PAYROLL`) and deterministically marking expired DNIs, payrolls older than 3 months, or name-mismatching payrolls as discarded.
  2. For `DNI_NIF` (only if a valid `DNI_NIF` has not already been found for the tenant), extract `{ name, firstLastname, secondLastname?, idNumber }` (`secondLastname` optional, others mandatory) with a simple model (`gpt-4o-mini`), validate Spanish DNI/NIE format + non-empty names + tenant name match, and retry once with a mid model (`gpt-4o`) if validation fails.
  3. For `PAYROLL` (only if a valid `PAYROLL` has not already been found for the tenant), extract `{ name, firstLastname, secondLastname?, netMonthlyIncome }` with a simple model (`gpt-4o-mini`), validate non-empty names + tenant name match + positive net income, and retry once with a mid model (`gpt-4o`) if validation fails.
  4. Stop processing further documents for a tenant as soon as both a valid `DNI_NIF` and a valid `PAYROLL` have been extracted for that tenant.
- Includes the `mock-incofisa` REST API endpoints (`/api/mock-incofisa/kamino/crr/dni` and `/api/mock-incofisa/kamino/crr/score`): DNI validation returns `200 OK` (`true`) when the last numeric digit of the DNI (2nd-to-last character) is odd and `400` (`false`) when even (failing the prequalification with `"DNI inválido según Incofisa"`, whereas a `500` or unexpected Incofisa error fails with `"Error al conectar con Incofisa"`); scoring hashes the query parameters into a deterministic numerical hash and maps the last 2 digits to a score in `1..100` (`00` -> `100`, `01` -> `1`, ..., `99` -> `99`).
- Once a prequalification finishes (`COMPLETED` or `FAILED`), its execution result (`started_at`, `finished_at`, `status`, `score`, `max_monthly_rent`, `error_message`) is saved in the second immutable table (`tepre_executions`), while the first table (`tepre_requests`) stores the `prequalification_id` and intermediate/pending request data.
- When querying or rendering a prequalification by `prequalificationId`:
  - If the ID does not exist in either table, the exposed interface/UI box MUST report status `"Not found"`.
  - If the ID exists in `tepre_requests` but has not yet finished (no record in `tepre_executions`), it MUST report status `"Pending"`.
  - If the ID exists in the immutable `tepre_executions` table, it returns the finished outcome (either the error and error message, or the 1–100 score + maximum monthly rent).

#### Interface Summary
1. `requestTenantPrequalification`: Asynchronous backend function that validates and queues a prequalification request (1–2 tenants and their document IDs) into `tepre_requests` and immediately returns `{ prequalificationId, status: 'Pending', receivedAt }`.
2. `getTenantPrequalificationStatus`: Backend function that receives `prequalificationId` and returns `"Not found"` if unexisting, `"Pending"` if not yet finished, or the immutable finished result (error + message, or score + maximum rent) from `tepre_executions`.
3. `processPendingPrequalifications`: Backend batch processor function (invoked every 10 minutes by scheduler/API glue) that executes pending prequalification requests and writes immutable results into `tepre_executions`.
4. `mockIncofisaDniHandler`: Backend Next.js route handler for `GET /api/mock-incofisa/kamino/crr/dni` implementing the odd/even 2nd-to-last DNI character rule.
5. `mockIncofisaScoreHandler`: Backend Next.js route handler for `GET /api/mock-incofisa/kamino/crr/score` implementing the 2-last-digits deterministic hash score (`00=100`, `01=1`..`99=99`).
6. `TenantPrequalificationResultBox`: Frontend React component that receives `prequalificationId` as a prop and renders a card/box showing `"Not found"` for unexisting IDs, `"Pending"` for unfinished requests, the error message on failure, or the 1–100 score and maximum monthly rent (35% of net income) on success.

---

### 2.2. Versioned document extraction cache (`tepre_processed_documents`) & embeddable `TenantPrequalificationPanel`
Caches per-document OpenAI classification and extraction outcomes inside `tepre_processed_documents` keyed by `(document_id, version)` (current version `2`) so that documents already analyzed under the current extraction version are reused directly (`fromCache: true`) across underwriting runs without calling OpenAI again. Also exposes a self-contained React component `TenantPrequalificationPanel` designed to be embedded into sibling slices (such as `tenant_manager`'s `TenantDetailPage`), allowing `team-panel` users to trigger a new prequalification for 1–2 tenants, process/refresh pending runs, browse a paginated history (maximum 5 items per page) of all prequalifications for those tenant(s), and click any prequalification item to inspect its final result alongside the per-document classification/extraction details and cache-hit indicators.

#### Other Requirements
- Before calling OpenAI for any `documentId` in the sequential document state machine, query `tepre_processed_documents` where `document_id = docId` and `version = 2` (`CURRENT_EXTRACTION_VERSION = 2`).
- If a cached row is found for `version = 2`, reuse its `result_json` (`fromCache: true`) without invoking OpenAI; otherwise run the OpenAI classification and extraction workflow (`fromCache: false`) and persist the result in `tepre_processed_documents` with `version = 2` both in the table column and inside `result_json` (`{ version: 2, documentType, classification, extractedDni, extractedPayroll, isValid, discardReason }`).
- Persist per-document evaluation snapshots (including `documentId`, `tenantId`, `version`, `fromCache`, `documentType`, `classification`, `extractedDni`, `extractedPayroll`, `isValid`, and `discardReason`) inside `tepre_executions.extraction_details` so the UI detail view can display the exact documents evaluated in each run.
- `TenantPrequalificationPanel` must be 100% self-contained: it accepts only `tenants: Array<{ tenantId: string; tenantName?: string; documentIds: string[]; documents?: Array<{ id: string; title?: string | null; fileName?: string }> }>` and manages its own server actions/queries for triggering prequalifications, processing pending requests, paginating history (max 5 per page, sorted newest first), and expanding per-item detail views.

#### Interface Summary
1. `TenantPrequalificationPanel`: Self-contained embeddable React component accepting `tenants` (1–2 tenants with `tenantId`, optional `tenantName`, `documentIds`, and optional `documents` display metadata) that provides a prequalification trigger button, pending run processor/refresh, 5-per-page paginated prequalification history, and click-to-inspect detail view showing final outcome and per-document extraction/cache breakdown.
2. `listPrequalificationsByTenants`: Backend service function returning paginated prequalification history (up to 5 items per page, merging pending requests and immutable executions) for a given array of `tenantIds`.
