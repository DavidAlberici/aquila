# Aquila Library: `<library_name>`

## Metadata
- **Library Name:** `<library_name>`
- **Scope:** `<frontend | backend | universal>`
- **External Library Dependencies:** `<none | explicit human-approved aquila-library-xxx.md>`

## Agent Policy
- **Preset:** `fully-automated` <!-- Options: fully-automated | plan-gated | locked -->
- **Custom Instructions:**
  - `<Optional plain-English constraints, e.g. "Breaking signature changes in index.ts require human approval.">`

## 1. Purpose & Semantic Intent
<Concise description of the generic, cross-cutting utility this library provides (must hold zero vertical business logic and zero slice dependencies).>

## 2. Exposed API & Usage
1. `<ExportedClassHookOrFunction>(...)`: <Signature, behavior, and clear example of how any Aquila slice imports and uses it from `aquila-libraries/<library_name>/index.ts`.>
