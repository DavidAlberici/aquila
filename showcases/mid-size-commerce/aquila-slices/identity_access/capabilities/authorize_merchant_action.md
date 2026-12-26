---
capability: authorize_merchant_action
title: "Authorize Merchant Console Action"
slice: identity_access
summary: "Verifies that an authenticated merchant staff principal holds the required RBAC permission before executing privileged back-office operations."
use_cases:
  - govern-merchant-staff-roles
exports: [requireMerchantPermission]
calls:
  - slice: team_permissions
    symbols: [checkMerchantPermission]
---

# Capability: Authorize Merchant Console Action

## Flow & Payloads
1. Receives `{ principal, permissionKey, organizationId }`.
2. Rejects non-`merchant_staff` principals immediately with `403 Forbidden`.
3. Delegates policy lookup to `team_permissions.checkMerchantPermission`.

## Rules & Edge Cases
- Denies by default when an organization membership is suspended or missing.

## Interface & Host Glue
- `requireMerchantPermission(ctx, permissionKey: string): Promise<void>` used by host API route guards.
