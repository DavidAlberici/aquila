---
library: form_kit
summary: "Schema-validated enterprise form components built on design_system."
scope: frontend
libraries: [design_system]
exports: [FormShell, FieldInput, SelectBox, useFormState]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `form_kit`

## Purpose
Schema-validated enterprise form components built on design_system.

## Exposed API & Usage
Exports: `FormShell`, `FieldInput`, `SelectBox`, `useFormState`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
