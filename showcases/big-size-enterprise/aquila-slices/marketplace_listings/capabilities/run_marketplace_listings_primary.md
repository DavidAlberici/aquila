---
capability: run_marketplace_listings_primary
title: "Publish & Install Marketplace Apps"
slice: marketplace_listings
summary: "Implements publish & install marketplace apps inside marketplace_listings with strict tenant isolation and idempotent contracts."
purposes:
  - publish-partner-apps
exports: [runMarketplaceListings, getMarketplaceListingsStatus]
calls: 
  - slice: oauth_app_registry
    symbols: [executeOauthAppRegistry, queryOauthAppRegistry]
  - slice: sandbox_simulator
    symbols: [getSandboxSimulatorStatus]
---

# Capability: Publish & Install Marketplace Apps

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runMarketplaceListings`, `getMarketplaceListingsStatus` via `aquila-slices/marketplace_listings/index.ts`.
