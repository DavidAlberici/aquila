# CTO Mailbox — Inbox (`inbox/`)

Drop incoming messages for **`aquila-cto`** here using `<thread_id>-t<NN>.md` (e.g., `2026-12-18-tax-export-t01.md`).

Required YAML frontmatter fields: `thread_id`, `sender`, `turn`, `max_turns` (default `3`), `expect_reply` (`true | false`), optional `related_purposes`, and `created_at`, followed by `## Message`. Once processed, `aquila-cto` moves the file to `../archive/`.
