---

# 4. `.cursor/skills/api-data-layer/SKILL.md`

```md
---

name: api-data-layer
description: >
Server-state and API architecture for Whale using TanStack React Query.
Use when implementing API clients, queries, mutations, pagination,
infinite queries, query keys, cache invalidation, optimistic updates,
request/response types, or server synchronization.
paths:

- "src/api/\*_/_.ts"
- "src/api/\*_/_.tsx"
- "src/services/\*_/_.ts"
- "src/services/\*_/_.tsx"
- "src/queries/\*_/_.ts"
- "src/queries/\*_/_.tsx"
- "src/hooks/\*_/_.ts"
- "src/hooks/\*_/_.tsx"

---

# Whale API Data Layer

Use TanStack React Query for server-owned state.

Examples of server state:

- coaches
- coach profiles
- certifications
- availability
- reviews
- favorites
- bookings
- training sessions
- packages
- users
- messages
- notifications
- payments
- earnings

Do not duplicate these resources into Zustand as another source of truth.

---

# Layering

Preferred architecture:

```text
Screen / Component
        ↓
React Query Hook
        ↓
API Service / Repository
        ↓
HTTP Client
        ↓
Backend
```
