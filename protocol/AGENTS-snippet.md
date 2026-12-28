# Drop-In `AGENTS.md` / `CLAUDE.md` Snippets (`0.7.20261228`)

Pick **one** snippet: **Core-Only** (no `agentic-development/`) or **Core + Flow** (an `agentic-development/aquila-flow.md` preset is installed).

---

## Snippet A — Aquila Core Only

```markdown
## Aquila Architecture (`0.7.20261228` — Aquila Core)

This repository uses **Aquila Core** (`aquila-rules.md`): deterministic YAML frontmatter contracts (`Purposes -> Optional Use Cases -> Capabilities`, optional `aquila-personas/`) organized into black-box `aquila-slices/` and `aquila-libraries/`, with canonical context layers enforced by `aquila-read`. There is no agent orchestration—use normal PRs and this single assistant.

1. **Context Before Code (Blindfold):** Load context with `node .agent/skills/aquila-read/scripts/read-context.mjs --layer <layer>`:
   - Product/outcome questions → `--layer product`; QA/persona work → `--layer personas`; planning across slices → `--layer architecture` (default, drill down via `--slices` / `--use-cases`); implementing inside one box → `--layer box:<slice_or_library>`.
   - NEVER read another box's internal code; use its public `index.ts` barrel and `.md` contracts only.
2. **Contracts First:** Keep slice/capability/library YAML frontmatter + mandatory H2 skeletons valid, `aquila-purposes.md` / `aquila-personas/*.md` strictly outcome-focused, family-only `calls`, unique `<5-char>_` DB prefixes, the unified `own_capabilities` rule, and per-box `policy` (`locked` / `plan-gated` / `migration-gated` need explicit human approval).
3. **Verify:** Before finishing, run `node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer <layer>` and the Aquila Command Center `--lint`.
4. **Interactive Chats Only — Local Human Profile:** If `aquila-user.local.md` exists (git-ignored), read it (`read-context.mjs --interactive`) and adapt tone, vocabulary, and architectural detail to its `profile` and `detail_level`. If it does not exist, proceed with repo defaults without asking. Never copy its contents into commits or contracts.
```

---

## Snippet B — Aquila Core + Aquila Flow

```markdown
## Aquila Architecture (`0.7.20261228` — Aquila Core + Aquila Flow)

This repository uses **Aquila Core** (`aquila-rules.md`, canonical context layers via `aquila-read`) plus the optional **Aquila Flow** Way of Working configured in `agentic-development/aquila-flow.md` (agent roster, per-agent queues in `agentic-development/queues/<agent>/{pending,in-progress,done}/`, and the shared HITL inbox `agentic-development/queues/human/{pending,done}/`).

1. **Interactive Chats — Routing via the Local Human Profile:**
   - If `aquila-user.local.md` exists (git-ignored), read it first (`read-context.mjs --interactive`):
     - Route generic, open-ended feature requests to its `default_skill` (`aquila-product` for a business co-founder, `aquila-cto` for a technical co-founder—even on the exact same shared Git repo).
     - Adapt tone, vocabulary, and architectural detail to `profile` and `detail_level` in every skill.
     - When triaging `queues/human/pending/`, highlight items whose `audience` matches the user's `profile` (`product` vs `tech`), and explicitly warn a `business` user before they approve a `tech` migration/architecture escalation.
   - If it does not exist, default to `aquila-cto` (`.agent/skills/aquila-cto/SKILL.md`) and proceed without blocking the user.
   - Explicit requests win: "run the queue" → `aquila-flow`; "talk product" → `aquila-product`; persona/QA authoring → `aquila-persona`.
2. **Blindfolded Context:** Every skill loads only its Core layer via `node .agent/skills/aquila-read/scripts/read-context.mjs --layer <layer>` (`product` | `personas` | `architecture` | `box:<name>`) and never reads other boxes' internal code. Verify writes with `layer-guard.mjs --verify-git --layer <layer> --can-message <queues>`.
3. **Flow Invariants:** one item per agent queue at a time; only `cteo` executes code inside `<repo-cteo>` and only `cteo` creates/promotes `-plan.md`; only `cto` edits `aquila-purposes.md` and slice specs (upstream agents send `proposal` / `bug-report` envelopes to `queues/cto/pending/`); any `turn > max_turns` goes to `queues/human/pending/`.
4. **Background Execution:** Scheduled ticks run `node .agent/skills/aquila-flow/scripts/aquila-step.mjs <agent> --runner <cli>` (or `--prepare` / `--finalize` inside IDE schedulers). The Mailman owns all queue moves and commits.
5. **Strict Guardrails:**
   1. **Headless Immunity:** Background executions (`aquila-step.mjs`, cron `cto` / `cteo` / `persona-qa`) MUST NEVER read `aquila-user.local.md`. Contract YAML, work orders, and code commits must remain 100% deterministic regardless of whose machine runs the loop.
   2. **Zero-Ceremony Fallback:** If `aquila-user.local.md` does not exist, proceed seamlessly using repo defaults without blocking the user.
```
