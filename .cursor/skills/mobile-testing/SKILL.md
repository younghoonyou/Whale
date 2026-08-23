---

# 7. `.cursor/skills/mobile-testing/SKILL.md`

```md
---

name: mobile-testing
description: >
Testing and quality standards for the Whale React Native application.
Use when writing tests, fixing regressions, reviewing a feature, validating
acceptance criteria, implementing critical flows, or deciding what should be
tested.
paths:

- "\*_/_.test.ts"
- "\*_/_.test.tsx"
- "\*_/_.spec.ts"
- "\*_/_.spec.tsx"
- "e2e/\*_/_"
- "**tests**/\*_/_"

---

# Whale Mobile Testing

Test behavior, not implementation trivia.

Prioritize confidence in marketplace-critical flows.

Testing priorities:

1. Booking/payment integrity
2. Authentication and authorization UI behavior
3. Coach verification
4. Package accounting
5. Training lifecycle
6. Reviews
7. API error handling
8. Core navigation
9. State reset behavior
10. Accessibility

---

# Testing Layers

Use the testing tools already installed in the repository.

Do not introduce a second competing test stack without reason.

Use a combination of:

```text
unit tests
component/integration tests
end-to-end tests
```
