---
id: "YYYY-MM-DD-NN-slug"               # required; matches filename (without .md)
from: "<agent-id | human>"             # required; sender (e.g. product, persona-qa, confluence-sync, cto, human)
to: "<agent-id | human>"               # required; MUST match the target queue folder agentic-development/queues/<to>/
type: "proposal"                       # proposal | bug-report | question | hitl-escalation (work orders: see work-order-template.md)
thread_id: "YYYY-MM-DD-topic-slug"     # required; preserved across every follow-up hop of the conversation
turn: 1                                # required integer >= 1; incremented on each hop within thread_id
max_turns: 3                           # required integer >= 1 (default 3); circuit breaker threshold
related_purposes: []                   # optional aquila-purposes.md purpose slugs
related_use_cases: []                  # optional aquila-purposes.md use_case slugs
created_at: "YYYY-MM-DDTHH:mm:ssZ"     # required ISO-8601 timestamp

# Required ONLY when to == "human" (type == "hitl-escalation"):
# audience: "any"                      # product | tech | any (aids co-founder triage)
# reason: "needs-clarification"        # max-turns-exceeded | policy-locked | policy-migration-gated | policy-plan-gated | destructive-db-change | needs-clarification
# return_to: "cto"                     # agent queue that should receive the resolution next
---

<!--
Aquila Flow Unified Queue Envelope (`0.7.20261228`)
Location: agentic-development/queues/<to>/pending/<id>.md
Lifecycle: pending/ -> in-progress/ (single-worker lock, claimed by aquila-step.mjs) -> done/
           Any item with turn > max_turns is routed by aquila-step.mjs straight to queues/human/pending/.
Keep messages strictly outcome-focused when addressed to/from `product` or `persona-qa`.
-->

# <Concise Message Title>

## Message
<proposal: the confirmed user/business outcome or Use Case (with verifiable `acceptance` bullets) to plan.
 bug-report: the failed acceptance bullet, steps to reproduce, expected vs. actual behavior, and UX friction observed.
 question: one focused question.
 hitl-escalation: a concise thread summary and the exact decision the human must make.>

## Resolution
<!-- Filled by the receiving agent (or the human for queues/human/) before moving the item to done/:
     decision taken, follow-up message ids emitted (e.g. queues/cteo/pending/<id>.md), or "No action". -->
