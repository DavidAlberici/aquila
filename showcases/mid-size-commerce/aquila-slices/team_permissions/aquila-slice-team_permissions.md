---
slice: team_permissions
summary: "Child slice of identity_access managing merchant roles, granular permission grants, and the RBAC management drawer."
parent: identity_access
children: []
calls: []
libraries: [postgres_client, ui_primitives]
db_prefix: teamp_
policy:
  preset: plan-gated
  instructions:
    - "Any new permission key must be documented in the role matrix before rollout."
---

# Aquila Slice: `team_permissions`

## Domain & Intent
Stores merchant organization memberships and role-to-permission mappings (`catalog:write`, `finance:export`, `fulfillment:dispatch`) cleanly isolated from core authentication tables.

## Capabilities
- **Evaluate Role Policies** (`capabilities/evaluate_role_policies.md`) — Checks merchant permissions and renders the team RBAC assignment drawer.

## Database
### `teamp_role_assignments`
- `id` (uuid): Primary key
- `organization_id` (uuid): Merchant organization ID
- `user_id` (uuid): Staff member user ID
- `role_slug` (text): `owner` | `catalog_editor` | `finance_auditor` | `warehouse_ops`
- `granted_at` (timestamptz): Assignment timestamp

## Non-Functional Requirements
- Permission lookups are cached in-memory for 30 seconds with immediate invalidation on role mutation.
