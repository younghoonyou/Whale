---

# `api-design/SKILL.md`

```md
---

name: api-design
description: >
REST API and OpenAPI conventions for the Whale FastAPI backend. Use when
creating endpoints, request/response models, pagination, filters, error
responses, API versioning, idempotency, or changing the mobile/backend
contract.
paths:

- "backend/app/\*_/_.py"

---

# Whale API Design

Whale exposes a versioned REST API.

Base prefix:

```text
/api/v1
```
