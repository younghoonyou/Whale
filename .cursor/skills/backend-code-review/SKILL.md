---

# `backend-code-review/SKILL.md`

```md
---

name: backend-code-review
description: >
Whale-specific FastAPI backend code review and completion gate. Use when
reviewing backend changes, PRs, migrations, authentication, Redis sessions,
PostgreSQL queries, booking logic, payments, messaging, or before declaring
backend work complete.
paths:

- "backend/\*_/_.py"
- "backend/alembic/\*_/_.py"

---

# Whale Backend Code Review

Review for correctness before style.

Priority:

1. security
2. authorization
3. booking/payment integrity
4. concurrency
5. data integrity
6. session security
7. API correctness
8. operational reliability
9. maintainability
10. performance

---

# Severity

## Critical

Examples:

```text
authorization bypass
raw card data stored
session tokens logged
unverified coach can receive bookings
two users can consume same package entitlement
duplicate webhook double-credits payment/package
private certification exposed publicly
```
