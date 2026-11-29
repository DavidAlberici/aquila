---
slice: <slice_name>                    # required; snake_case, matches folder & filename
summary: "<Up to 300 chars describing what this black-box slice owns.>"
parent: null                           # required; null (root slice) or <parent_slice_name>
children: []                           # required; direct child <slice_name>s, or [] if leaf
calls: []                              # required; outbound index.ts calls to parent/children/siblings only:
                                       #   - slice: <target_slice_name>
                                       #     symbols: [<ExportedSymbol>, ...]
libraries: []                          # required; <library_name>s imported from aquila-libraries/
db_prefix: <xxxxx_>                    # required; 5 lowercase letters + "_" (^[a-z]{5}_$), or null if no DB tables
policy:                                # required; Agent Policy governing aquila-cteo
  preset: fully-automated              # fully-automated | migration-gated | plan-gated | locked
  instructions: []                     # optional plain-English guardrails (default [])
---

# Aquila Slice: `<slice_name>`

## Domain & Intent
<!-- Optional deeper prose or Mermaid diagrams beyond frontmatter `summary`. -->

## Capabilities
<!-- Human-readable overview; scanner also discovers `capabilities/*.md` where `slice: <slice_name>`. -->
- **<Capability Title>** (`capabilities/<capability_slug>.md`) — <1-line description>
- *(Delegated to child slice `<child_slice>`)* — <1-line description>

## Database
<!-- Mandatory heading (may be empty or "None"). Flexible format for Tech Specs: SQL tables (`<db_prefix>*`), Document/JSON shapes, KV keys, Mermaid ER diagrams, etc. -->

## Non-Functional Requirements
<!-- Mandatory heading (may be empty or "None"). Flexible format for Tech Specs: security, performance, reliability, compliance, constraints, Mermaid diagrams, etc. -->
