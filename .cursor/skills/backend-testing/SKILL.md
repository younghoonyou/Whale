---

# `backend-testing/SKILL.md`

```md
---

name: backend-testing
description: >
Testing standards for the Whale FastAPI backend. Use when writing backend
tests, fixing regressions, testing PostgreSQL transactions, Redis sessions,
authorization, booking concurrency, payment idempotency, or API behavior.
paths:

- "backend/tests/\*_/_.py"
- "backend/app/**/tests/**/\*.py"
- "backend/\*_/_.test.py"

---

# Whale Backend Testing

Use:

- pytest
- pytest-asyncio
- httpx AsyncClient
- PostgreSQL test database
- Redis test instance

Test business behavior, not FastAPI internals.

---

# Do Not Use SQLite as PostgreSQL Substitute

Important domain tests should run against PostgreSQL.

SQLite does not accurately reproduce:

```text
PostgreSQL locking
constraints
JSON behavior
PostGIS
transaction behavior
concurrency
```
