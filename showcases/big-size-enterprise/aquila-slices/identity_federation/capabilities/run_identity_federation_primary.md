---
capability: run_identity_federation_primary
title: "SAML & OIDC Federated Login"
slice: identity_federation
summary: "Implements saml & oidc federated login inside identity_federation with strict tenant isolation and idempotent contracts."
purposes:
  - saml-oidc-login
exports: [runIdentityFederation, getIdentityFederationStatus]
calls: 
  - slice: scim_directory
    symbols: [executeScimDirectory, queryScimDirectory]
  - slice: access_policies
    symbols: [getAccessPoliciesStatus]
---

# Capability: SAML & OIDC Federated Login

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runIdentityFederation`, `getIdentityFederationStatus` via `aquila-slices/identity_federation/index.ts`.
