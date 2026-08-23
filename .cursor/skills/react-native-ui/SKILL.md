---

# 3. `.cursor/skills/react-native-ui/SKILL.md`

```md
---

name: react-native-ui
description: >
React Native implementation conventions for Whale. Use when implementing
screens, components, navigation, lists, forms, modals, bottom sheets,
accessibility, keyboard handling, images, icons, or mobile interactions.
paths:

- "\*_/_.tsx"
- "\*_/_.jsx"

---

# React Native UI

Build Whale as a production-quality React Native mobile application.

Use TypeScript.

Prefer function components and hooks.

---

# Component Principles

Components should be:

- focused
- reusable where appropriate
- strongly typed
- easy to test
- free of unrelated business logic

Prefer:

```tsx
export function CoachCard(props: CoachCardProps) {
  // ...
}
```
