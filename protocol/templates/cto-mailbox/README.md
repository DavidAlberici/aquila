# CTO Mailbox (`agentic-development/cto-mailbox/`)

Minimal, Git-tracked asynchronous message interface connecting optional external extensions (black-box Persona drivers, architectural checks, CI/monitoring alerts, async human bridges, or fresh-context `cto:self` queries) to **`aquila-cto`**.

## Folders & Naming Convention

- **`inbox/`** — Incoming markdown messages (`<thread_id>-t<NN>.md`) awaiting processing by `aquila-cto`.
- **`outbox/`** — Outgoing CTO replies (`<thread_id>-t<NN>.md`), written **only** when the incoming message sets `expect_reply: true`.
- **`archive/`** — Processed `inbox/` messages moved here by `aquila-cto` as an immutable audit trail.

## Circuit Breaker & Governance

- Multi-turn threads are strictly bounded by `turn` and `max_turns` (default `3`). When `turn >= max_turns` without a clean resolution, `aquila-cto` stops bouncing, writes a thread summary into `agentic-development/development-queue/human-in-the-loop/`, and (when `expect_reply: true`) posts a final `outbox/` reply with `status: "escalated-hitl"` and `hitl_ref`.
- Use `protocol/templates/cto-mailbox-message-template.md` for the exact YAML frontmatter schemas.
