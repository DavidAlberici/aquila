---
name: requirements-sync
description: >-
  Example upstream Aquila Flow ingestion agent stub (`0.7.20261228`, `enterprise`
  preset, `--layer product`). On each tick, reads newly approved requirements
  from an external system (e.g., Confluence pages or Jira epics via the repo's
  configured MCP/CLI tools), translates them into outcome-only `proposal`
  envelopes, and drops them into `agentic-development/queues/cto/pending/`.
  Never edits `aquila-purposes.md`, slices, or code.
---

# Requirements Sync — Upstream Ingestion Stub (`requirements-sync`)

> **Stub:** Copy to `<repo>/.agent/skills/requirements-sync/SKILL.md` and replace the "Source System" section with your real connector (Confluence, Jira, Linear, Notion, ...).

## Context Layer & Boundaries
- Bound to **`--layer product`** (`aquila-purposes.md` only). Blindfolded from slices, libraries, DB tables, and code.
- **Writes only** new envelopes in `agentic-development/queues/cto/pending/` (`can_message: [cto]`). Never mutates `aquila-purposes.md` (single-writer: `cto`).

## Source System
- Query the external system for requirements marked *Approved for Build* since the last synced id (track the last synced external key inside each proposal body, never in a side file).

## Tick Procedure
1. Read the claimed message (if any) plus `aquila-purposes.md` from the prompt bundle.
2. For each new approved requirement, check whether an equivalent Purpose / Use Case already exists (avoid duplicates).
3. Write one `type: proposal` envelope per requirement (`from: requirements-sync`, `to: cto`, fresh `thread_id`, `turn: 1`, `max_turns: 3`, `related_purposes` / `related_use_cases` when obvious) using `protocol/templates/queue-message-template.md`, describing the outcome and verifiable `acceptance` bullets in plain business language (no stack, slice, or table names).
4. Record what was synced under `## Resolution` in the claimed item and stop; `aquila-step.mjs --finalize` verifies and commits.
