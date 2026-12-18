<!--
CTO Mailbox Envelope Templates (`0.5.20261218`)
File naming convention: `<thread_id>-t<NN>.md` (e.g., `2026-12-18-tax-export-t01.md`)

1. Incoming Message -> `agentic-development/cto-mailbox/inbox/<thread_id>-t<NN>.md`
2. Outgoing CTO Reply (written ONLY when `expect_reply: true`) -> `agentic-development/cto-mailbox/outbox/<thread_id>-t<NN>.md`
-->

---
thread_id: "<YYYY-MM-DD-topic-slug>"
sender: "<persona:id | check:arch | human:async | cto:self>"
turn: 1                                # integer >= 1
max_turns: 3                           # hard cap before automatic HITL escalation (default: 3)
expect_reply: true                     # false = fire-and-forget (no outbox file written)
related_purposes: []                   # optional aquila-purposes.md slugs
created_at: "<YYYY-MM-DDTHH:mm:ssZ>"
---

## Message
<Describe the observed product friction, architectural check finding, or async question.>

<!-- =======================================================================
     OUTGOING CTO REPLY TEMPLATE (`cto-mailbox/outbox/<thread_id>-t<NN>.md`)
     (Use separate file when replying; included below as reference schema)
     =======================================================================

---
thread_id: "<YYYY-MM-DD-topic-slug>"
in_reply_to: "<YYYY-MM-DD-topic-slug-t01.md>"
recipient: "<original sender>"
turn: 2
max_turns: 3
status: "work-order-queued"            # answered | needs-clarification | work-order-queued | escalated-hitl
work_order_ref: ""                     # optional; e.g. "2026-12-18-01-slug.md"
hitl_ref: ""                           # populated when status == "escalated-hitl"
created_at: "<YYYY-MM-DDTHH:mm:ssZ>"
---

## CTO Response
<Concise decision, answer, single follow-up question, queued work order reference, or HITL escalation summary.>
-->
