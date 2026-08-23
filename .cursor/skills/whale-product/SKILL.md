---
name: whale-product
description: >
  Product and domain rules for Whale, a C2C sports coaching marketplace.
  Use when implementing or modifying learner flows, coach flows, onboarding,
  profiles, discovery, reviews, messaging, training sessions, certifications,
  packages, marketplace behavior, or product copy.
---

# Whale Product

## Purpose

Whale is a C2C sports training marketplace.

Whale connects learners with qualified local coaches for:

- Fitness
- Tennis
- Pickleball

A qualified individual can apply to become a coach, submit certification,
define their price and availability, and provide coaching directly to learners.

Whale is not a gym-class application and is not a social network.

The core marketplace relationship is:

Learner → discovers coach → evaluates trust → books → trains → reviews → books again.

The product should optimize for:

1. Trust
2. Coach discovery
3. Clear pricing
4. Qualification verification
5. Easy booking
6. Location
7. Scheduling
8. Communication
9. Reviews
10. Repeat training

---

# Core User Model

A Whale account is a single user account.

Do NOT permanently classify an account as only a learner or only a coach.

A user may:

- use Whale as a learner
- apply to become a coach
- become a verified coach
- continue using learner functionality after becoming a coach
- switch between learner and coach experiences

Model roles/capabilities rather than creating separate user accounts.

Example conceptual model:

```ts
type UserCapabilities = {
  canLearn: boolean;
  canCoach: boolean;
};
```
