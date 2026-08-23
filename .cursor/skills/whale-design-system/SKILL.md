---

# 2. `.cursor/skills/whale-design-system/SKILL.md`

```md
---

name: whale-design-system
description: >
Whale mobile design system and visual language. Use when creating or modifying
screens, components, layouts, typography, colors, spacing, icons, buttons,
cards, forms, navigation, loading states, empty states, or other UI.
paths:

- "\*_/_.tsx"
- "\*_/_.jsx"
- "tailwind.config.\*"
- "nativewind-env.d.ts"

---

# Whale Design System

Whale should feel:

- trustworthy
- modern
- calm
- professional
- approachable
- premium but not luxurious
- community-oriented

Do not make Whale look like:

- an aggressive bodybuilding application
- a cryptocurrency dashboard
- an enterprise dashboard
- a social media feed
- a neon fitness application

---

# Technology

Prefer existing Whale shared components in `src/components`, then React Native primitives styled with NativeWind.

Do not add or use `@toss/tds-react-native`.
