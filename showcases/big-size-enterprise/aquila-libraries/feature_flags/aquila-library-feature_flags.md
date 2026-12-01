---
library: feature_flags
summary: "Tenant-scoped feature flag evaluation and gradual percentage rollouts."
scope: universal
libraries: [telemetry_core]
exports: [isFlagEnabled, getVariant, FlagProvider]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `feature_flags`

## Purpose
Tenant-scoped feature flag evaluation and gradual percentage rollouts.

## Exposed API & Usage
Exports: `isFlagEnabled`, `getVariant`, `FlagProvider`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
