# Aquila Showcases (`0.6.20261226`)

Two mock Aquila mini-projects containing pure Aquila `.md` contracts (plus minimal declarative `src/App.tsx` route stubs for Host Glue discovery) to test topology generation, governance linting, Use Case traceability, and Command Center UI rendering at different scales.

## Included Mini-Projects

| Showcase | Domain | Purposes | Use Cases | Slices | Capabilities | Libraries | Queue Items | Purpose |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| [`mid-size-commerce/`](./mid-size-commerce/) | **NovaCart** (B2B/B2C Commerce) | 18 (3 levels) | 9 (3 actors) | 13 (2 levels) | 16 | 5 | 6 | Realistic specs, cross-slice `use_cases` (`actor` + `acceptance`), shared capabilities, progressive Day-1 bare leaves, SQL schemas, policies, active `-plan.md` lock |
| [`big-size-enterprise/`](./big-size-enterprise/) | **AetherGrid** (Enterprise Cloud) | 60 (3 levels) | 0 (Day-1 mode) | 42 (3 levels) | 84 | 12 | 14 | Large-scale stress test & backward-compatibility proof for SVG topology layout, edge routing, pan/zoom, search/filter, and DB Atlas rendering |

---

## Quick Test Commands

### Option A: Using `npm` scripts inside `packages/aquila-command-center`

```bash
cd packages/aquila-command-center

# Mid-size showcase (NovaCart)
npm run showcase:mid:lint    # Governance linter
npm run showcase:mid:dev     # Live interactive Command Center (http://localhost:4177)
npm run showcase:mid:map     # Generates showcases/mid-size-commerce/aquila-map.html

# Big-size showcase (AetherGrid)
npm run showcase:big:lint    # Governance linter
npm run showcase:big:dev     # Live interactive Command Center (http://localhost:4177)
npm run showcase:big:map     # Generates showcases/big-size-enterprise/aquila-map.html
```

### Option B: Running the CLI directly from the repo root (just like any normal repo)

```bash
# Mid-size showcase
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/mid-size-commerce --lint
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/mid-size-commerce --dev
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/mid-size-commerce

# Big-size showcase
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/big-size-enterprise --lint
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/big-size-enterprise --dev
node packages/aquila-command-center/bin/aquila-command-center.mjs showcases/big-size-enterprise
```
