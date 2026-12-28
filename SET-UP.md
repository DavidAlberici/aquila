# Aquila Setup Guide (`0.7.20261228`)

> **One-Prompt Agent Setup:** Paste this into any coding agent inside your target repository:
>
> ```text
> Set up Aquila in this repo following <url>/SET-UP.md
> ```
>
> *(If you are an AI coding agent executing this file: complete **Path 1** in the target repository, then ask the user whether they also want **Path 2 (Aquila Flow)** and which preset. Infer stack details from the repo where possible and ask only for values that cannot be determined.)*

Aquila `0.7` is two modular halves:

- **Aquila Core** — `aquila-rules.md`, `aquila-purposes.md` (+ optional `actors`), optional `aquila-personas/`, `aquila-slices/`, `aquila-libraries/`, the `aquila-read` skill (four canonical context layers + `layer-guard.mjs`), and the Aquila Command Center. **Zero** queues, worktrees, or schedulers.
- **Aquila Flow** *(optional)* — `agentic-development/aquila-flow.md` + per-agent queues + the shared `human` HITL inbox, the `aquila-step.mjs` Mailman, and focused agent skills.

> **Existing / Legacy Repositories:** Do **not** build an external file index for legacy code. List legacy folders under `Legacy Folders` in `aquila-rules.md`, treat unmarked files outside `aquila-slices/` and `aquila-libraries/` as pre-Aquila legacy, and grow new features inside Aquila boxes (Strangler-Fig style) without importing internal legacy files.

---

## Path 1 — Adopt Aquila Core Only (5 minutes)

### Step 1 — Folders & Optional Product Contracts
```bash
mkdir -p aquila-slices aquila-libraries .agent/skills
```
- *(Recommended)* Copy `protocol/templates/aquila-purposes-template.md` → `<repo>/aquila-purposes.md` (nestable outcome-only Purposes, progressive `use_cases`, optional top-level `actors`).
- *(Optional, progressive)* Copy `protocol/templates/aquila-persona-template.md` → `<repo>/aquila-personas/<persona-slug>.md` for black-box personas (`persona`, `title`, optional `actor`, `summary`, optional `focus_use_cases`; H2 `## Profile & Goals` + `## Verification Heuristics & Edge Cases`).

### Step 2 — Rules, Agent Instructions & `aquila-read`
1. Copy `protocol/aquila-rules-repo-lite.md` → `<repo>/aquila-rules.md` and fill out **`## 1. Project Stack Adapter`**: `Stack & DB`, `Host Glue Layer` (backticked paths; `layer-guard.mjs` reads them), `Public Barrels`, `Purposes & Use Cases Catalog`, `Personas Catalog`, `Migrations & Tests`, `Legacy Folders`.
2. Append **Snippet A — Aquila Core Only** from `protocol/AGENTS-snippet.md` to `<repo>/AGENTS.md` (and `CLAUDE.md` if used).
3. Copy `protocol/skills/aquila-read/` → `<repo>/.agent/skills/aquila-read/` (`read-context.mjs`, `layer-guard.mjs`, `layers-spec.mjs`, `yaml-lite.mjs`; zero dependencies, Node 20/22+).
4. Add `aquila-user.local.md` to `<repo>/.gitignore` (optional per-developer profile from `protocol/templates/aquila-user.local-template.md`; only interactive chats read it).

### Step 3 — Use the Canonical Context Layers
```bash
node .agent/skills/aquila-read/scripts/read-context.mjs --layer product            # aquila-purposes.md only
node .agent/skills/aquila-read/scripts/read-context.mjs --layer personas           # + aquila-personas/*.md
node .agent/skills/aquila-read/scripts/read-context.mjs                            # architecture (default; --slices / --use-cases drill-down)
node .agent/skills/aquila-read/scripts/read-context.mjs --layer box:order_checkout # one box + dependency barrels

# Prove a change stayed inside its layer (locally, in a pre-commit hook, or in CI):
node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer box:order_checkout --implementation
```

### Step 4 — Generate & View the Aquila Command Center
```bash
npm --prefix <path/to/aquila-first>/packages/aquila-command-center install
node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs <path/to/repo> --lint
node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs <path/to/repo> --out <path/to/repo>/aquila-map.html
```
Open `aquila-map.html` over `file://`: **CTO Topology**, **Purposes, Use Cases & Personas**, **Slice & Capability Pages**, and **Governance & DB Atlas**. Core-Only repos get **zero** Flow warnings and no Flow tab.

### Optional — Native CLI Hooks (Best-Effort Pre-Flight)
`layer-guard.mjs --verify-git` is the authoritative, CLI-agnostic check. Optionally mirror it pre-flight:

- **Claude Code** (`.claude/settings.json`):
  ```json
  { "hooks": { "PreToolUse": [ { "matcher": "Read|Write|Edit|MultiEdit|Glob|Grep",
    "hooks": [ { "type": "command", "command": "node .agent/skills/aquila-read/scripts/layer-guard.mjs --check-hook-stdin" } ] } ] } }
  ```
- **Gemini CLI** (`.gemini/settings.json`): add the same command under `hooks.BeforeTool` for `read_file|read_many_files|write_file|replace|glob|search_file_content`.
- Activate per session with `AQUILA_LAYER=<layer>` (plus `AQUILA_CAN_MESSAGE`, `AQUILA_IMPLEMENTATION=1`, `AQUILA_INTERACTIVE=1` as needed); without `AQUILA_LAYER` the hook is a no-op. Exit `2` blocks the tool call with the reason on stderr.
- **OpenCode** (`opencode.json`): mirror the layer's write globs under `permission.edit` (e.g. `"aquila-slices/cart_sessions/**": "deny"` for other boxes) and keep `"bash": "ask"`.
- **Codex CLI** (`~/.codex/config.toml`): create one `[profiles.aquila-<layer>]` per layer with `sandbox_mode = "workspace-write"` and rely on `--verify-git` after each run (Codex has no per-path hook).

---

## Path 2 — Add Aquila Flow (Optional Agentic Way of Working)

### Step 5 — Pick a Preset (`protocol/presets/`)
| Preset | Agents | For |
| :--- | :--- | :--- |
| `solo-tech` | `cto` (interactive) → `cteo` (cron, `<repo-cteo>`) | Technical founder |
| `solo-business` | `product` (interactive front door) → `cto` → `cteo` → `persona-qa` | Business founder (+ optional technical co-founder) |
| `enterprise` | `requirements-sync` (Confluence/Jira poll stub) → `cto` → `cteo` → `persona-qa` | Requirement ingestion + `plan-gated` / `migration-gated` / `locked` governance |

```bash
mkdir -p agentic-development
cp <aquila-first>/protocol/presets/<preset>/aquila-flow.md agentic-development/aquila-flow.md
for q in <agent ids from aquila-flow.md>; do mkdir -p agentic-development/queues/$q/{pending,in-progress,done}; done
mkdir -p agentic-development/queues/human/{pending,done}
find agentic-development/queues -type d -empty -exec touch {}/.gitkeep \;
```
Edit `worktree:` (e.g. `../<repo>-cteo`), keep `branch: dev`, and optionally set `lint_command:` (e.g. `node <aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs . --lint`) and `runners:` overrides.

### Step 6 — Flow Skills & Agent Instructions
- Copy `protocol/skills/{aquila-flow,aquila-cto,aquila-cteo}/` → `<repo>/.agent/skills/` (all presets) plus `aquila-product` and `aquila-persona` (`solo-business`, `enterprise`) and, for `enterprise`, `protocol/presets/enterprise/skills/requirements-sync/`.
- Replace Snippet A with **Snippet B — Aquila Core + Aquila Flow** from `protocol/AGENTS-snippet.md`.
- Validate: `node .agent/skills/aquila-flow/scripts/aquila-step.mjs --validate`.

### Step 7 — Create the Isolated `<repo-cteo>` Worktree
```bash
git -C <repo> worktree add --detach <repo-cteo> dev
```
Install/link dependencies and dev `.env` files inside `<repo-cteo>` so builds, migrations, and tests run in isolation. Only `cteo` ever works there.

### Step 8 — Multi-Founder Profiles (Optional)
Each founder copies `protocol/templates/aquila-user.local-template.md` → `<repo>/aquila-user.local.md` (git-ignored): `profile: business` + `default_skill: aquila-product`, or `profile: tech` + `default_skill: aquila-cto`, plus `detail_level`. Interactive chats route and adapt tone accordingly and highlight `queues/human/pending/` items whose `audience` matches; headless loops never read it.

### Step 9 — Schedule the Mailman (`aquila-step.mjs`)
- **OS cron / Task Scheduler** (per agent with `trigger: cron`):
  ```bash
  */10 * * * * cd <repo> && node .agent/skills/aquila-flow/scripts/aquila-step.mjs cteo --runner claude   # or opencode | codex | gemini
  */15 * * * * cd <repo> && node .agent/skills/aquila-flow/scripts/aquila-step.mjs cto  --runner claude
  ```
- **In-IDE schedulers** (`/schedule`, automations): prompt the agent with *"Run `node .agent/skills/aquila-flow/scripts/aquila-step.mjs --prepare cteo`; if it prints a bundle, follow it, then run `--finalize cteo`."*
- Inspect anytime: `aquila-step.mjs --status` (counts + human inbox), `aquila-step.mjs <agent> --runner dry-run` (read-only preview).

Each tick enforces `concurrency: 1` per queue, skips `cteo` items blocked by `depends_on` or live `-plan.md` locks, escalates `turn > max_turns` / un-signed-off `locked` boxes / invalid envelopes straight to `queues/human/pending/` with zero LLM tokens, builds a blindfolded bundle (`read-context.mjs --layer <agent.layer>`, never `--interactive`), and finalizes only after `layer-guard.mjs --verify-git`, envelope validation, and `lint_command` pass.

---

## Upgrading from `0.6` to `0.7` (`0.6.20261226` → `0.7.20261228`)

All Core contracts (slices, capabilities, libraries, `aquila-purposes.md`, the unified `own_capabilities` rule) are **100% unchanged**; `read-context.mjs` defaults to `--layer architecture`, so every `0.6` invocation keeps working.

1. **Split Flow rules out of `aquila-rules.md`:** re-base `<repo>/aquila-rules.md` on `protocol/aquila-rules-repo-lite.md` (keep your Stack Adapter values; add `Personas Catalog (Optional)`), and **remove** the `Worktrees` and `Queues & Mailbox` lines—they now live in `agentic-development/aquila-flow.md` (`worktree:`, agent roster). Core-Only adopters stop here (and may delete `agentic-development/development-queue/` once drained).
2. **Add `agentic-development/aquila-flow.md`** from the preset matching your old setup (`solo-tech` = the `0.6` CTO → CTEO pipeline).
3. **Delete `agentic-development/cto-mailbox/`** (archive anything still useful as `proposal` / `bug-report` envelopes in `queues/cto/pending/`).
4. **Move `development-queue/` into unified queues** and add the YAML envelope (`id`, `from: cto`, `to`, `type`, `thread_id`, `turn`, `max_turns`, `created_at`, plus `target_slices`, `target_libraries`, `depends_on`, `resume_branch` for work orders; `audience`, `reason`, `return_to` for human items) using `protocol/templates/work-order-template.md`:

   | `0.6` | `0.7` |
   | :--- | :--- |
   | `development-queue/queue/` | `queues/cteo/pending/` |
   | `development-queue/in-progress/` | `queues/cteo/in-progress/` |
   | `development-queue/completed/` | `queues/cteo/done/` |
   | `development-queue/human-in-the-loop/` | `queues/human/pending/` (`type: hitl-escalation`, `return_to: cteo`) |
   | `cto-mailbox/{inbox,outbox,archive}/` | *(removed)* → `queues/cto/{pending,done}/` envelopes |

   Update any `-plan.md` `policy.instructions` that point at `human-in-the-loop/` paths.
5. **Refresh `.agent/skills/`:** copy `protocol/skills/aquila-read/` (now with `layer-guard.mjs`, `layers-spec.mjs`, `yaml-lite.mjs`), `aquila-flow`, `aquila-cto`, `aquila-cteo`, and—if used—`aquila-product`, `aquila-persona`; swap `AGENTS.md` to Snippet A or B.
6. **Add `aquila-user.local.md` to `.gitignore`.**
7. **Verify:** `aquila-step.mjs --validate`, `aquila-command-center.mjs . --lint` (a leftover `development-queue/` or `cto-mailbox/` triggers `LEGACY_FLOW_LAYOUT` with this migration hint), and regenerate `aquila-map.html`.

---

## Verification Checklist

- [ ] `<repo>/aquila-rules.md` exists with `## 1. Project Stack Adapter` filled out (no Worktrees/Queues lines).
- [ ] `.agent/skills/aquila-read/` is installed; `read-context.mjs --layer product | personas | architecture | box:<name>` run cleanly.
- [ ] `layer-guard.mjs --verify-git --layer <layer>` passes on a clean tree.
- [ ] `AGENTS.md` (and `CLAUDE.md`) contains the `0.7.20261228` Snippet A (Core-Only) or Snippet B (Core + Flow).
- [ ] `aquila-user.local.md` is listed in `.gitignore`.
- [ ] `aquila-command-center.mjs <repo> --lint` passes and `aquila-map.html` opens in the browser.
- [ ] *(Flow)* `agentic-development/aquila-flow.md` + queues exist, `aquila-step.mjs --validate` passes, `<repo-cteo>` worktree runs tests, and schedules call `aquila-step.mjs` per agent.
