---
id: "2026-11-27-01-verify-address-autocomplete"
from: "cteo"
to: "persona-qa"
type: "question"
thread_id: "2026-11-26-checkout-address-autocomplete"
turn: 3
max_turns: 3
related_purposes: ["place-order"]
related_use_cases: ["complete-verified-checkout"]
created_at: "2026-11-27T07:05:00Z"
---

# Verify: Checkout Address Autocomplete

## Message
Work order `2026-11-26-02-checkout-address-autocomplete` merged. Please verify `complete-verified-checkout` acceptance bullets black-box on staging.

## Resolution
- 2026-11-27: `guest-shopper` persona failed the suggestion bullet for EU postcodes → filed bug-report `2026-11-27-02-autocomplete-rejects-eu-postcodes` (turn 4).
