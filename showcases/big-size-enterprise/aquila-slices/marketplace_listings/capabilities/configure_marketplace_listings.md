---
capability: configure_marketplace_listings
title: "Configure MarketplaceListings Rules"
slice: marketplace_listings
summary: "Implements configure marketplacelistings rules inside marketplace_listings with strict tenant isolation and idempotent contracts."
purposes:
  - publish-partner-apps
exports: [MarketplaceListingsPanel, updateMarketplaceListingsConfig]
calls: []
---

# Capability: Configure MarketplaceListings Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `MarketplaceListingsPanel`, `updateMarketplaceListingsConfig` via `aquila-slices/marketplace_listings/index.ts`.
