# Aquila Flow Presets (`0.7.20261228`)

Convention-over-configuration starting points. Pick one, copy it into your target repository, and adjust only what you must.

| Preset | Installs | Agents (`id` → Core layer) | Best For |
| :--- | :--- | :--- | :--- |
| [`core-only/`](./core-only/) | **Aquila Core only** (no `agentic-development/`) | — (bring your own workflow: PRs, manual coding, any single IDE agent) | Teams that want contracts, blindfolded context, linting, and `aquila-map.html` without agent orchestration |
| [`solo-tech/`](./solo-tech/) | Core + Flow | `cto` → `architecture` (interactive) · `cteo` → `implementation` (cron, `<repo-cteo>`) | A technical founder planning slices directly |
| [`solo-business/`](./solo-business/) | Core + Flow | `product` → `product` (interactive front door) · `cto` → `architecture` (cron) · `cteo` → `implementation` (cron) · `persona-qa` → `personas` (cron) | A business founder (optionally alongside a technical co-founder via `aquila-user.local.md`) |
| [`enterprise/`](./enterprise/) | Core + Flow | `requirements-sync` → `product` (cron poll stub) · `cto` · `cteo` · `persona-qa` | Organizations ingesting requirements from Confluence/Jira with `plan-gated` / `migration-gated` governance |

Every Flow preset also uses the single shared HITL inbox `agentic-development/queues/human/{pending,done}/`.

## Installing a Flow Preset

```bash
# from <repo> (on dev), with <aquila-first> checked out next to it
mkdir -p agentic-development
cp <aquila-first>/protocol/presets/<preset>/aquila-flow.md agentic-development/aquila-flow.md

# create one queue per declared agent + the shared human inbox (add .gitkeep so Git tracks empty folders)
for q in <agent ids...>; do mkdir -p agentic-development/queues/$q/{pending,in-progress,done}; done
mkdir -p agentic-development/queues/human/{pending,done}

# Flow skills
cp -r <aquila-first>/protocol/skills/{aquila-flow,aquila-cto,aquila-cteo} .agent/skills/        # solo-tech
cp -r <aquila-first>/protocol/skills/{aquila-product,aquila-persona} .agent/skills/            # solo-business / enterprise

# validate
node .agent/skills/aquila-flow/scripts/aquila-step.mjs --validate
```

Then replace `<repo>` in `worktree:`, create the worktree (`git worktree add --detach ../<repo>-cteo dev`), optionally set `lint_command:`, and schedule `aquila-step.mjs <agent> --runner <cli>` per agent `trigger` (see each preset's `## Scheduling`).
