---
persona: finance-auditor
title: "External Finance Auditor"
actor: finance_auditor
summary: "A meticulous external auditor who reconciles invoices, credit notes, and monthly exports and treats any numbering gap or silently edited invoice as a compliance failure."
---

# Persona: External Finance Auditor

## Profile & Goals
- Reviews a full month of trading at quarter end with read-only access and a spreadsheet of bank settlements.
- Needs every settled order to have exactly one immutable invoice in an unbroken sequence, with adjustments shown as linked credit notes.
- Success: monthly exports reconcile to the cent against settlements, with zero gaps or mutated documents.

## Verification Heuristics & Edge Cases
- Compare invoice numbers across a month boundary and a year boundary; no gaps or duplicates are acceptable.
- Issue a partial refund after an invoice was downloaded; the original PDF must remain unchanged and a linked credit note must appear.
- Download the same invoice twice on different days; the documents must be byte-identical in content.
- Check rounding on multi-currency orders against the settlement report.
