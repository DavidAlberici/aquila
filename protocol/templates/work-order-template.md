---
id: "YYYY-MM-DD-NN-slug"               # required; matches filename (without .md)
from: "cto"                            # required; usually cto (or human when queued manually)
to: "cteo"                             # required; work orders always target queues/cteo/
type: "work-order"
thread_id: "YYYY-MM-DD-topic-slug"     # required; preserved from the originating proposal / bug-report thread
turn: 1                                # required integer >= 1 (originating turn + 1)
max_turns: 3                           # required integer >= 1 (default 3)
related_purposes: []                   # optional purpose slugs
related_use_cases: []                  # optional use_case slugs
created_at: "YYYY-MM-DDTHH:mm:ssZ"     # required ISO-8601 timestamp

# Required when to == "cteo":
target_slices: []                      # bare snake_case slice names (new or existing)
target_libraries: []                   # bare snake_case library names (new or existing)
depends_on: []                         # work order ids that must be in queues/cteo/done/ first
resume_branch: "none"                  # "none" or the existing feature branch when resuming from HITL

# Optional:
# human_signoff: []                    # box names a human explicitly unlocked (required to touch `policy.preset: locked` boxes)
# purposes_graduation: false           # true when this order atomically updates aquila-purposes.md (first use_cases on an existing purpose)
---

<!--
Aquila Flow Work Order (`0.7.20261228`) — a `queues/cteo/` message using the unified envelope + build fields.
Location: agentic-development/queues/cteo/pending/<id>.md
Only `cteo` creates/promotes `*-plan.md` locks and only `cteo` executes code inside `<repo-cteo>`.
-->

# Work Order: <Concise Title>

## 1. Objective & Context
<What is being added or changed, which product `purposes` / `use_cases` it serves, and any atomic `aquila-purposes.md` graduation updates (set `purposes_graduation: true`).>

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

## 3. Host Glue Wiring
- <Host routes, layouts, auth guards, or cron/API wrappers CTEO should wire—or "None">

## 4. Human Decisions / Approvals Log
- `<YYYY-MM-DD>: Created via aquila-cto.`

## 5. Execution Receipt (Filled by CTEO)
- Pending in `queues/cteo/pending/`.
