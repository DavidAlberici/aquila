---
library: <library_name>                # required; snake_case, matches folder & filename
summary: "<Up to 300 chars describing this generic, cross-cutting utility.>"
scope: universal                       # required; frontend | backend | universal
libraries: []                          # required; human-approved Aquila library dependencies, or []
exports: []                            # required; public symbols exported via aquila-libraries/<library_name>/index.ts
policy:                                # required; Agent Policy governing aquila-cteo
  preset: fully-automated              # fully-automated | plan-gated | locked
  instructions: []                     # optional plain-English guardrails (default [])
---

# Aquila Library: `<library_name>`

## Purpose
<!-- Concise description of the generic, cross-cutting utility this library provides (zero business logic, zero slice dependencies). -->

## Exposed API & Usage
<!-- Signatures, behavior, env/config notes, and examples of importing from `aquila-libraries/<library_name>/index.ts`. -->

## Non-Functional Requirements
<!-- Mandatory heading (may be empty or "None"). Performance, security, runtime compatibility, constraints, etc. -->
