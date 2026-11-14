# Work Order: <Concise Title>

## Queue Metadata
- **ID:** `YYYY-MM-DD-NN-<slug>`
- **Created By:** `aquila-cto`
- **Target Slices:** `<slice_a, slice_b | none>`
- **Target Libraries:** `<lib_a | none>`
- **Depends On:** `<none | YYYY-MM-DD-NN-other-slug.md>`
- **Resume Branch:** `none`

## 1. Objective & Context
<Clear intentional summary of what is being added or changed and why.>

## 2. Target Slice / Library Specifications
### Slice: `<slice_name>` (`<new | update>`)
- **Parent / Children / Allowed Interactions:** `<Parent, Children, Allowed family scope>`
- **5-Letter DB Prefix:** `<xxxxx_>`
- **Agent Policy:** `<fully-automated | migration-gated | plan-gated | locked>` + `<Custom Instructions if any>`
- **Capability (`2.X. <Title>` -> `capabilities/<capability_slug>.md`):**
  - **Intent & Access:** <Happy path, actors, validation rules>
  - **Slice Relations:** <None | Delegates to child slice ... | Calls sibling slice ...>
  - **Database Schema Intent:** <Tables/columns to add or modify under `<xxxxx_>`, or "None">
  - **Public `index.ts` Exports:** <Exact FE component / FE function / BE function names and DTOs>

## 3. Host Glue Wiring (`app/`)
- <Host routes, layouts, auth guards, or cron/API wrappers CTEO should wire—or "None">

## 4. Human Decisions / Approvals Log
- `<YYYY-MM-DD>: Created with user via aquila-cto.`

## 5. Execution Receipt (Filled by CTEO)
- Pending in `queue/`.
