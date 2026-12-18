# CTO Mailbox — Outbox (`outbox/`)

Holds **`aquila-cto`** replies (`<thread_id>-t<NN>.md`) for messages that specified `expect_reply: true`.

Each reply declares YAML frontmatter fields `thread_id`, `in_reply_to`, `recipient`, `turn`, `max_turns`, `status` (`answered | needs-clarification | work-order-queued | escalated-hitl`), optional `work_order_ref`, `hitl_ref` (populated when `status == "escalated-hitl"`), and `created_at`, followed by `## CTO Response`.
