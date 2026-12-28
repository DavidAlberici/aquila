# Aquila Showcases (`0.7.20261228`)

Two mock Aquila mini-projects containing pure Aquila `.md` contracts (plus minimal declarative `src/App.tsx` route stubs for Host Glue discovery) that demonstrate **Aquila Core** at different scales and both flavours of the optional **Aquila Flow** presets: topology generation, governance linting, Use Case traceability, personas, agent pipelines, per-agent queues, the shared HITL inbox, and Command Center rendering.

## Included Mini-Projects

| Showcase | Domain | Purposes | Use Cases | Personas | Slices | Capabilities | Libraries | Flow Preset | Queue Messages | Demonstrates |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: | :--- |
| [`mid-size-commerce/`](./mid-size-commerce/) | **NovaCart** (B2B/B2C Commerce) | 18 (3 levels) | 9 (3 actors) | 3 | 13 (2 levels) | 16 | 5 | `solo-business` (`product` → `cto` → `cteo` → `persona-qa`) | 17 | Cross-slice `use_cases`, personas via `focus_use_cases` *and* `actor` matching, full proposal → work order → persona verification → bug-report threads, a `turn > max_turns` circuit-breaker escalation, `plan-gated` HITL holding a live `-plan.md` lock, and `product` / `tech` / `any` audiences |
| [`big-size-enterprise/`](./big-size-enterprise/) | **AetherGrid** (Enterprise Cloud) | 60 (3 levels) | 0 (Day-1 mode) | 0 | 42 (3 levels) | 84 | 12 | `enterprise` (`confluence-sync` → `cto` → `cteo` → `persona-qa`) | 17 | Large-scale layout stress test, an upstream Confluence discovery agent (`poll: true`), `locked` boxes with `human_signoff`, and a zero-token `policy-locked` Mailman escalation |

**Core-Only check:** copy either showcase without its `agentic-development/` folder and run `--lint`—it passes with zero Flow diagnostics and the generated `aquila-map.html` hides the Flow & Queues tab.

---

## Quick Test Commands

### Option A: `npm` scripts inside `packages/aquila-command-center`

```bash
cd packages/aquila-command-center

npm run showcase:mid:lint    # Governance + queue envelope linter (NovaCart)
npm run showcase:mid:dev     # Live interactive Command Center (http://localhost:4177)
npm run showcase:mid:map     # Generates showcases/mid-size-commerce/aquila-map.html

npm run showcase:big:lint
npm run showcase:big:dev
npm run showcase:big:map
```

### Option B: CLI directly from the repo root (just like any normal repo)

```bash
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/mid-size-commerce --lint
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/mid-size-commerce --out showcases/mid-size-commerce/aquila-map.html

# Canonical context layers & Flow plumbing (read-only)
node protocol/skills/aquila-read/scripts/read-context.mjs showcases/mid-size-commerce --layer personas
node protocol/skills/aquila-flow/scripts/aquila-step.mjs --status --repo showcases/mid-size-commerce
node protocol/skills/aquila-flow/scripts/aquila-step.mjs cto --runner dry-run --repo showcases/big-size-enterprise
```

> The showcases live inside `aquila-first`, so `aquila-step.mjs --prepare` / `--finalize` (which commit on the Flow `branch: dev`) are meant for real target repositories; use `--status`, `--validate`, and `--runner dry-run` here.
