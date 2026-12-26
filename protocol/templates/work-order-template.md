# Work Order: <Concise Title>

## Queue Metadata
- **ID:** `YYYY-MM-DD-NN-<slug>`
- **Created By:** `aquila-cto`
- **Target Slices:** `<slice_a, slice_b | none>`
- **Target Libraries:** `<lib_a | none>`
- **Depends On:** `<none | YYYY-MM-DD-NN-other-slug.md>`
- **Resume Branch:** `none`

## 1. Objective & Context
<Clear summary of what is being added or changed, which product `purposes` / `use_cases` it serves, and any atomic `aquila-purposes.md` graduation updates when adding the first `use_cases` to an existing purpose.>

## 2. Target Slice / Library Specifications
### Slice: `<slice_name>` (`<new | update>`)
- **Frontmatter Updates:** `summary` (<= 300 chars), `parent`, `children`, `calls` (`slice` + `symbols`), `libraries`, `db_prefix`, `policy` (`preset` + `instructions`)
- **Database (`## Database`):** <Tables/collections/keys to add or modify under `<db_prefix>`, or "No changes">
- **Non-Functional Requirements (`## Non-Functional Requirements`):** <New/updated NFRs, or "No changes">
- **Capability (`capabilities/<capability_slug>.md`):**
  - **Frontmatter:** `title`, `summary` (<= 300 chars), `use_cases: [<uc-slug>, ...]` and/or `purposes: [<purpose-slug>, ...]`, `exports: [<Symbol>, ...]`, `calls` (subset of slice `calls`, or `[]`)
  - **Flow & Payloads:** <Inputs, DTOs, step-by-step logic, outputs>
  - **Rules & Edge Cases:** <Business constraints, validation, error states>
  - **Interface & Host Glue:** <Exact signatures/props for `index.ts` exports and host glue notes>

## 3. Host Glue Wiring (`app/`)
- <Host routes, layouts, auth guards, or cron/API wrappers CTEO should wire—or "None">

## 4. Human Decisions / Approvals Log
- `<YYYY-MM-DD>: Created with user via aquila-cto.`

## 5. Execution Receipt (Filled by CTEO)
- Pending in `queue/`.
