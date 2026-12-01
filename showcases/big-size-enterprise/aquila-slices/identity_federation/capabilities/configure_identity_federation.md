---
capability: configure_identity_federation
title: "Configure IdentityFederation Rules"
slice: identity_federation
summary: "Implements configure identityfederation rules inside identity_federation with strict tenant isolation and idempotent contracts."
purposes:
  - saml-oidc-login
exports: [IdentityFederationPanel, updateIdentityFederationConfig]
calls: []
---

# Capability: Configure IdentityFederation Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `IdentityFederationPanel`, `updateIdentityFederationConfig` via `aquila-slices/identity_federation/index.ts`.
