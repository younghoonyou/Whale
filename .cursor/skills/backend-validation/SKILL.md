---

# `backend-validation/SKILL.md`

```md
---

name: backend-validation
description: >
Authoritative backend validation rules for Whale. Use when implementing
Pydantic schemas, domain validation, booking rules, coach application
validation, package validation, reviews, availability, pricing, or any
user-submitted data.
paths:

- "backend/app/\*_/_.py"

---

# Whale Backend Validation

Backend validation is authoritative.

The React Native application may perform early validation for UX, but the server
must independently validate all important rules.

Use two distinct validation layers.

```text
Pydantic
→ request shape / primitive validation

Service/domain validation
→ business rules
```
