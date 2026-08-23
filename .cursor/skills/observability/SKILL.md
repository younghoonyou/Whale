---

# `observability/SKILL.md`

```md
---

name: observability
description: >
Logging, metrics, tracing, health checks, audit events and operational
observability rules for the Whale FastAPI backend. Use when adding logs,
metrics, request middleware, health endpoints, tracing, alerts, or debugging
production behavior.
paths:

- "backend/\*_/_.py"

---

# Whale Backend Observability

Production systems must be observable without exposing sensitive data.

Use structured logs.

Prefer JSON in production.

---

# Standard Log Fields

Useful fields:

```text
timestamp
level
service
environment
request_id
trace_id
user_id when available
route
method
status_code
duration_ms
message
```
