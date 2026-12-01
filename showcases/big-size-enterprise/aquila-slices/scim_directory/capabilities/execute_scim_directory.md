---
capability: execute_scim_directory
title: "Automated SCIM Group Sync"
slice: scim_directory
summary: "Implements automated scim group sync inside scim_directory with strict tenant isolation and idempotent contracts."
purposes:
  - scim-user-sync
exports: [executeScimDirectory, queryScimDirectory]
calls: []
---

# Capability: Automated SCIM Group Sync

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeScimDirectory`, `queryScimDirectory` via `aquila-slices/scim_directory/index.ts`.
