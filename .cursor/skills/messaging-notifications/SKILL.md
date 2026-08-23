---

# `messaging-notifications/SKILL.md`

```md
---

name: messaging-notifications
description: >
Whale messaging, realtime communication, WebSocket, Redis pub/sub,
notifications and inbox architecture. Use when implementing conversations,
messages, unread counts, push notifications, system events, realtime updates,
or notification delivery.
paths:

- "backend/app/\*_/_.py"

---

# Whale Messaging and Notifications

Whale has two related but distinct systems:

```text
Messages
= learner ↔ coach communication

Notifications
= Whale/system-generated user events
```
