---

# `database-data-model/SKILL.md`

```md
---

name: database-data-model
description: >
PostgreSQL, SQLAlchemy 2.x, database modeling, indexing, transactions,
migrations and concurrency rules for Whale. Use when creating or modifying
models, repositories, Alembic migrations, constraints, indexes, queries, or
transactional business logic.
paths:

- "backend/app/\*_/_.py"
- "backend/alembic/\*_/_.py"
- "backend/alembic.ini"

---

# Whale Database and Data Model

Whale uses PostgreSQL as its durable relational database.

Use:

- PostgreSQL
- SQLAlchemy 2.x
- async database access
- Alembic migrations

Redis does not replace PostgreSQL.

Redis is primarily used for:

- sessions
- ephemeral cache
- realtime pub/sub
- rate limiting
- short-lived operational data

---

# Primary Keys

Prefer UUID identifiers for domain resources.

Example:

```python
id: Mapped[UUID]
```
