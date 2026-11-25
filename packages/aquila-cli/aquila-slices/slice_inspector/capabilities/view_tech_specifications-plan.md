---
capability: view_tech_specifications
title: "View Slice Tech Specifications"
slice: slice_inspector
summary: "Displays a slice's DB prefix, structured DB tables/columns, non-functional requirements, linked Aquila libraries, and slice diagnostics."
intentions:
  - navigate-architecture-and-governance
  - validate-aquila-governance
exports:
  - TechSpecificationsViewProps
  - TechSpecificationsView
calls: []
---

# Capability: View Slice Tech Specifications (PLAN)

## Flow & Payloads
- Displays `db_prefix` (or `"Stateless (db_prefix: null)"`), parsed `dbTables` (each table with columns: name, type, constraints, description, and prefix-match indicator) plus raw `databaseMarkdown` when no structured tables were extracted.
- Displays structured `nfrItems` (`category` + `text`) and fallback `nfrMarkdown`.
- Displays referenced `libraries` (resolving each name from `libraries` prop to show summary, scope, and exports).
- Displays slice-specific `diagnostics` filtered to `slice:<name>` or `capability:<name>/*`.

## Rules & Edge Cases
- Shows clean `"None"` empty states for stateless slices or empty NFR sections.

## Interface & Host Glue
```ts
export interface TechSpecificationsViewProps {
  slice: SliceNode;
  libraries: LibrarySpec[];
  diagnostics: Diagnostic[];
}
export function TechSpecificationsView(props: TechSpecificationsViewProps): JSX.Element;
```
