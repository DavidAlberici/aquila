---
capability: execute_customs_manifests
title: "Generate Customs Commercial Manifests"
slice: customs_manifests
summary: "Implements generate customs commercial manifests inside customs_manifests with strict tenant isolation and idempotent contracts."
purposes:
  - generate-customs-docs
exports: [executeCustomsManifests, queryCustomsManifests]
calls: []
---

# Capability: Generate Customs Commercial Manifests

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeCustomsManifests`, `queryCustomsManifests` via `aquila-slices/customs_manifests/index.ts`.
