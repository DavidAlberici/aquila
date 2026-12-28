---
default_own_capabilities: false        # optional (default false); applies to any purpose with `children` or `use_cases`
# actors: [buyer, seller, admin]       # optional; when declared, validates `use_cases[].actor` and aquila-personas/*.md `actor` values
purposes:
  - id: <parent-purpose-slug>          # required; globally unique kebab-case slug across ALL purposes and use_cases
    title: "<Human-Readable Purpose Title>"
    summary: "<Up to 300 chars describing why this part of the product exists.>"
    # own_capabilities: false          # optional single-rule override: true permits direct capability `purposes` links;
                                       # false forbids direct capability links (even on a bare purpose before use_cases exist)
    children:                          # optional; nested child purposes of unlimited depth
      - id: <lean-purpose-slug>        # bare leaf (no children & no use_cases) -> defaults to own_capabilities: true
        title: "<Day-1 Leaf Purpose Title>"
        summary: "<Up to 300 chars; capabilities can link directly via `purposes: [<lean-purpose-slug>]` until use_cases are added.>"
      - id: <graduated-purpose-slug>   # has `use_cases` -> defaults to own_capabilities: false (capabilities must link via `use_cases`)
        title: "<Purpose With Use Cases>"
        summary: "<Up to 300 chars describing the user or business outcome.>"
        use_cases:
          - id: <use-case-slug>        # required; globally unique kebab-case slug referenced by capability `use_cases`
            title: "<Concrete User Story / Journey Title>"
            # actor: buyer             # optional; role/user type performing this use case
            summary: "<Up to 300 chars describing what the actor accomplishes across the app.>"
            # acceptance:              # optional; plain-English verifiable outcomes (ideal for QA & black-box aquila-personas/)
            #   - "<Verifiable user-visible precondition or outcome 1>"
            #   - "<Verifiable user-visible outcome 2>"
---

# Product Purposes

## Vision & Notes
<!-- Optional product context, actor ecosystems, user journeys, or Mermaid diagrams. Keep strictly user/business-outcome focused (no stack names, slice names, database tables, or implementation details). -->
