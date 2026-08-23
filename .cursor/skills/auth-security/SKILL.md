---

# `auth-security/SKILL.md`

```md
---

name: auth-security
description: >
Authentication, Redis-backed sessions, authorization and backend security
rules for Whale. Use when implementing login, logout, session management,
authorization, password handling, OAuth, permissions, security middleware,
account recovery, or protected endpoints.
paths:

- "backend/\*_/_.py"

---

# Whale Authentication and Security

Whale uses server-side sessions backed by Redis.

Authentication and authorization are separate concerns.

```text
Authentication
= Who is the user?

Authorization
= Is this user allowed to perform this action?
```
