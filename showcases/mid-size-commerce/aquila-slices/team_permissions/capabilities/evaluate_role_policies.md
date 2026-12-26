---
capability: evaluate_role_policies
title: "Evaluate & Assign Merchant Role Policies"
slice: team_permissions
summary: "Resolves whether a staff member holds a specific permission key and provides a UI drawer for assigning merchant roles."
use_cases:
  - govern-merchant-staff-roles
exports: [checkMerchantPermission, assignMerchantRole, RoleMatrixDrawer]
calls: []
---

# Capability: Evaluate & Assign Merchant Role Policies

## Flow & Payloads
- `checkMerchantPermission({ userId, organizationId, permissionKey })` -> `boolean`.
- `assignMerchantRole({ actorId, targetUserId, organizationId, roleSlug })` validates that at least one `owner` remains before downgrading a role.

## Rules & Edge Cases
- Prevents removing the last `owner` from an active merchant organization.

## Interface & Host Glue
- `RoleMatrixDrawer` is embedded inside merchant security settings; `checkMerchantPermission` is called by parent `identity_access`.
