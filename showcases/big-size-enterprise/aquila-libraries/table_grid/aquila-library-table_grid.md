---
library: table_grid
summary: "Virtualized high-density data grid capable of 50k+ rows with sorting and filtering."
scope: frontend
libraries: [design_system]
exports: [VirtualDataGrid, ColumnFilter, CsvExportButton]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `table_grid`

## Purpose
Virtualized high-density data grid capable of 50k+ rows with sorting and filtering.

## Exposed API & Usage
Exports: `VirtualDataGrid`, `ColumnFilter`, `CsvExportButton`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
