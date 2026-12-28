---
id: "2026-11-27-02-autocomplete-rejects-eu-postcodes"
from: "persona-qa"
to: "human"
type: "hitl-escalation"
thread_id: "2026-11-26-checkout-address-autocomplete"
turn: 4
max_turns: 3
related_purposes: ["place-order"]
related_use_cases: ["complete-verified-checkout"]
created_at: "2026-11-27T07:31:00Z"
audience: "any"
reason: "max-turns-exceeded"
return_to: "cto"
---

# Bug Report: Address Suggestions Ignore EU Postcode Formats

## Message
**Persona:** `guest-shopper` (first-time mobile buyer in Lisbon).

**Failed acceptance bullet:** "Typing 3+ characters of a street shows up to 5 matching address suggestions."

**Steps to reproduce:**
1. Add any in-stock product to the cart and open checkout as a guest on a phone-sized screen.
2. Type `Rua Augu` into the street field.

**Expected:** up to 5 Lisbon suggestions. **Actual:** no suggestions; postcode `1100-053` is rejected as invalid after manual entry.

## Resolution

## Mailman Escalation (aquila-step.mjs)
- Escalated from `agentic-development/queues/cto/pending/2026-11-27-02-autocomplete-rejects-eu-postcodes.md` to `agentic-development/queues/human/pending/2026-11-27-02-autocomplete-rejects-eu-postcodes.md` (reason: `max-turns-exceeded`, audience: `any`, return_to: `cto`).
- Circuit breaker: turn 4 > max_turns 3 on thread "2026-11-26-checkout-address-autocomplete".
- Zero LLM tokens spent. Record a decision under `## Resolution`, then re-queue to `queues/cto/pending/` (resetting `to`/`type` and `turn`) or archive to `queues/human/done/`.
