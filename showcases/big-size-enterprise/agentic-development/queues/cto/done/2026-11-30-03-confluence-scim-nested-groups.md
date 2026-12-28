---
id: "2026-11-30-03-confluence-scim-nested-groups"
from: "confluence-sync"
to: "cto"
type: "proposal"
thread_id: "2026-11-30-scim-nested-groups"
turn: 1
max_turns: 3
related_purposes: ["scim-user-sync"]
related_use_cases: []
created_at: "2026-11-30T11:00:00Z"
---

# Proposal: Nested Directory Groups Grant Access Automatically

## Message
Synced from Confluence page *IAM-2291 — Nested group provisioning* (status: Approved for Build).

Enterprise admins organize their workforce in nested directory groups. Users in a child group must automatically receive the workspace access granted to every parent group, and losing child-group membership must revoke that inherited access within one sync cycle.

## Resolution
- 2026-12-01: Queued work order `2026-12-01-02-scim-nested-groups` (turn 2) with `human_signoff` from the Identity & Access lead for the locked identity box.
