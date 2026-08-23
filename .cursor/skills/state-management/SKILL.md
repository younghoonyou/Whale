---

# 5. `.cursor/skills/state-management/SKILL.md`

```md
---

name: state-management
description: >
Client state architecture for Whale using Zustand. Use when creating or
modifying Zustand stores, onboarding state, booking draft state, learner/coach
mode, UI state, persisted local preferences, or deciding whether state belongs
in Zustand, React Query, component state, or navigation state.
paths:

- "src/store/\*_/_.ts"
- "src/store/\*_/_.tsx"
- "src/stores/\*_/_.ts"
- "src/stores/\*_/_.tsx"
- "src/state/\*_/_.ts"
- "src/state/\*_/_.tsx"
- "\**/*Store.ts"
- "\**/*Store.tsx"

---

# Whale State Management

Whale uses:

```text
TanStack React Query → server state
Zustand              → shared client state
React local state    → component-local state
Navigation state     → navigation
```
