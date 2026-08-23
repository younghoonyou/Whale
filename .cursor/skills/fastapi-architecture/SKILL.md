---
name: fastapi-architecture
description: >
  FastAPI backend architecture rules for Whale. Use when creating or modifying
  routers, services, repositories, dependencies, configuration, domain modules,
  database access, Redis integration, background work, or backend application
  structure.
paths:
  - 'backend/**/*.py'
  - 'backend/pyproject.toml'
---

# Whale FastAPI Architecture

Whale uses FastAPI as its backend API.

Primary technologies:

- Python 3.12+
- FastAPI
- Pydantic v2
- PostgreSQL
- SQLAlchemy 2.x async
- Alembic
- Redis
- pytest

The backend is authoritative for:

- authentication
- authorization
- coach verification
- bookings
- coach availability
- package balances
- reviews
- payments
- refunds
- earnings
- no-show outcomes
- marketplace eligibility

Never trust the React Native client as authoritative for business state.

---

# Architecture Style

Use domain-oriented vertical slices.

Preferred structure:

```text
backend/
├── app/
│   ├── main.py
│   │
│   ├── core/
│   │   ├── config.py
│   │   ├── security.py
│   │   ├── exceptions.py
│   │   ├── logging.py
│   │   └── dependencies.py
│   │
│   ├── db/
│   │   ├── session.py
│   │   ├── base.py
│   │   └── migrations/
│   │
│   ├── redis/
│   │   ├── client.py
│   │   └── sessions.py
│   │
│   └── domains/
│       ├── users/
│       ├── coaches/
│       ├── bookings/
│       ├── training/
│       ├── packages/
│       ├── reviews/
│       ├── payments/
│       ├── messaging/
│       └── notifications/
│
├── alembic/
└── tests/
```
