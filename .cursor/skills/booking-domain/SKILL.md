---

# 6. `.cursor/skills/booking-domain/SKILL.md`

```md
---

name: booking-domain
description: >
Whale booking, training, package, cancellation, no-show, scheduling, and
facility-fee domain rules. Use when implementing booking flows, training
sessions, coach availability, packages, checkout, cancellation, rescheduling,
completion, reviews, or booking-related backend integration.

---

# Whale Booking Domain

Booking is a core marketplace domain.

Do not model booking behavior as arbitrary UI booleans.

Use explicit domain states and server-controlled transitions.

---

# Concepts

Keep these concepts distinct:

```text
Coach
Availability
Booking
Training Session
Package
Payment
Facility
Review
No-Show Report
```
