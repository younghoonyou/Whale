---

# `payments-billing/SKILL.md`

```md
---

name: payments-billing
description: >
Payment, refund, package purchase, coach earnings and payout architecture for
Whale. Use when implementing payment provider integrations, checkout,
financial records, webhooks, idempotency, refunds, service fees, earnings, or
payout state.
paths:

- "backend/app/\*_/_.py"

---

# Whale Payments and Billing

Payments are high-integrity operations.

The backend is authoritative for:

```text
price
fees
tax
payment state
refund state
coach earnings
package entitlement
```
