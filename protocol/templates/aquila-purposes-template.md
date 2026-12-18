---
default_own_capabilities: false        # optional (default false); applies to parent purposes with non-empty `children`
purposes:
  - id: <parent-purpose-slug>          # required; globally unique kebab-case slug
    title: "<Human-Readable Purpose Title>"
    summary: "<Up to 300 chars describing why this part of the product exists.>"
    # own_capabilities: false          # optional override on parent nodes (true allows capabilities directly on this parent too)
    children:                          # optional; nested child purposes of any depth (leaves always accept capabilities)
      - id: <child-purpose-slug>       # referenced by capability frontmatter `purposes`
        title: "<Child Purpose Title>"
        summary: "<Up to 300 chars describing what this specific purpose fulfills.>"
---

# Product Purposes

## Vision & Notes
<!-- Optional product context, actor ecosystems, user journeys, or Mermaid diagrams. Keep strictly user/business-outcome focused (no stack names, database tables, or implementation details). -->
