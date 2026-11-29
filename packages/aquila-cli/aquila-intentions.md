---
intentions:
  - id: explore-product-intentions
    title: "Explore Product Intentions (CPO Screen)"
    summary: "Allow product owners and developers to explore high-level user intentions from an external product perspective and see clearly which features and slices deliver each outcome."
  - id: navigate-architecture-and-governance
    title: "Navigate Architecture & Governance (CTO Slice Map)"
    summary: "Provide a clean, minimalist Miro-lite canvas to pan, zoom, drag slice boxes, drill down into parent/child families, and inspect capabilities, DB schemas, NFRs, and AI governance policies."
  - id: track-upcoming-agentic-work
    title: "Track Upcoming CTO → CTEO Work (Queue & Sprouts)"
    summary: "Surface live development-queue status and active -plan.md locks directly as clickable sprouts on slice boxes and in a dedicated 4-column Work Board."
  - id: validate-aquila-governance
    title: "Validate Aquila Architecture Rules (CLI Linter)"
    summary: "Deterministically verify YAML frontmatter contracts, family-only call boundaries (no cousins), DB prefix isolation, and exported symbols in local dev or CI."
---

# Product Intentions (`aquila-cli`)

## Vision & Notes
`aquila-cli` is the zero-lock-in, LLM-free open-source companion to the Aquila protocol (`npx aquila map`, `npx aquila lint`). Its React UI slices are built cleanly so they can run locally on `localhost:4400` and be imported into future hosted/commercial Aquila products without forking.
