# Coach Marketplace Skill

````md
---
name: coach-marketplace
description: >
  Whale coach marketplace domain rules. Use when implementing coach discovery,
  coach profiles, coach applications, certification verification, pricing,
  availability, locations, ratings, reviews, coach mode, coach dashboard,
  earnings, booking eligibility, visibility, or marketplace trust features.
---

# Whale Coach Marketplace

Whale is a C2C sports coaching marketplace.

The coach marketplace must balance:

1. learner trust
2. coach flexibility
3. qualification verification
4. transparent pricing
5. availability accuracy
6. review integrity
7. booking conversion
8. marketplace safety

Supported initial sports:

- Fitness
- Tennis
- Pickleball

Do not build the marketplace in a way that prevents additional sports later.

---

# User and Coach Relationship

A coach is not a separate account type.

A Whale user can:

- act as a learner
- apply to become a coach
- become verified as a coach
- continue using learner functionality
- switch between learner and coach experiences

Conceptually:

```ts
type User = {
  id: string;
  learnerEnabled: boolean;
  coachStatus: CoachStatus;
};
```
````

Do not create duplicate learner and coach identities for the same person.

---

# Coach Lifecycle

Use explicit states.

Conceptual state model:

```ts
type CoachStatus =
  | 'not_applied'
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'verified'
  | 'action_required'
  | 'suspended';
```

A coach should not appear as publicly verified unless the backend explicitly
reports:

```text
verified
```

Do not infer verification from:

- uploaded certification
- submitted application
- completed profile
- payment configuration
- local Zustand state

The backend is authoritative.

---

# Coach Application

A coach application may include:

```text
sport
playing experience
coaching experience
certifications
profile photo
headline
bio
languages
specialties
skill levels coached
pricing
preferred locations
travel radius
availability
competition history
awards
optional video
```

Certification is required.

Training or playing video is optional.

Never reject or block the coach application solely because no video was
provided.

---

# Certification

Certification is a trust-critical feature.

Possible statuses:

```ts
type CertificationStatus =
  | 'not_submitted'
  | 'under_review'
  | 'verified'
  | 'action_required'
  | 'expired';
```

A certification may include:

```ts
type CoachCertification = {
  id: string;
  sportId: string;
  name: string;
  issuingOrganization: string;
  certificateNumber?: string;
  issueDate?: string;
  expirationDate?: string;
  status: CertificationStatus;
};
```

Never expose sensitive certification document URLs on public coach profiles.

Publicly display only appropriate metadata such as:

```text
Tennis Canada Instructor
Verified by Whale
Expires May 2028
```

Private uploaded documentation should remain private.

---

# Verification Badge

Use the public:

```text
Verified Coach
```

badge only when the coach is actually verified.

Do not show it for:

```text
submitted
under_review
action_required
expired
```

Use a shield/check icon.

Do not overuse verification badges throughout the UI.

---

# Coach Profile Completeness

Do not treat verification and profile completeness as the same state.

Examples:

```text
Certification verified
Profile incomplete
```

or:

```text
Profile complete
Certification under review
```

These are valid combinations.

Model them independently.

---

# Public Coach Visibility

A coach should only appear in learner discovery when marketplace eligibility
rules are satisfied.

Conceptually:

```text
coach verified
AND
profile publishable
AND
account active
AND
not suspended
```

Do not implement visibility using frontend-only filtering as a security
mechanism.

The backend should enforce marketplace eligibility.

---

# Coach Discovery

Learners discover coaches primarily through Explore.

Important coach-search attributes include:

```text
sport
location
distance
price
rating
review count
experience
skill levels coached
availability
verified status
languages
specialties
```

Search/filter should remain backend-driven where possible.

Do not fetch every coach and perform all marketplace filtering in Zustand.

---

# Coach Card

The coach card exists to help the learner decide whether to inspect the full
profile.

Show the most useful information first.

Recommended information:

```text
profile image
name
Verified Coach badge
sport
rating
review count
playing/coaching experience
approximate location
distance
starting price
next availability
favorite action
```

Example:

```text
Daniel Park ✓
Tennis

★ 4.9 · 84 reviews
5 years coaching
Burnaby · 2.3 km

From $45/hour
Available Tue
```

Avoid:

- full biography
- certification document details
- huge image cards
- social metrics
- followers
- likes

---

# Coach Profile

The public profile should answer:

1. Who is this coach?
2. Are they verified?
3. What do they coach?
4. What skill levels do they teach?
5. How experienced are they?
6. What do other learners say?
7. How much do they charge?
8. Where do they train?
9. When are they available?
10. How do I book?

Recommended section order:

```text
identity
verification
rating
sport
price
booking CTA

about
experience
specialties
certifications
training locations
pricing/packages
availability
video
competition history
reviews
```

Do not put a large biography before the most important booking information.

---

# Coach Experience

Keep playing and coaching experience distinct.

Example:

```ts
type CoachExperience = {
  playingYears: number;
  coachingYears: number;
};
```

Do not label someone as having 10 years of coaching experience when they have:

```text
10 years playing
2 years coaching
```

---

# Skill Levels Coached

Support:

```text
beginner
intermediate
advanced
```

Do not assume every coach teaches every level.

Allow sport-specific skill systems later.

---

# Specialties

Specialties should be sport-aware.

Examples:

## Tennis

```text
serve
forehand
backhand
footwork
match strategy
beginner fundamentals
```

## Pickleball

```text
serve
return
dinking
third-shot drop
positioning
strategy
```

## Fitness

```text
strength
mobility
technique
muscle building
general fitness
```

Avoid hardcoding these inside unrelated UI components.

Use backend/configuration where available.

---

# Coach Pricing

A coach sets their own training rate.

Minimum booking duration:

```text
1 hour
```

Possible offerings:

```text
single session
5-session package
10-session package
```

Packages are optional.

A coach may offer only:

```text
$50/hour
```

without offering any packages.

Do not require discounts for package offerings.

---

# Price Display

Use clear pricing.

Examples:

```text
$45 / hour

5 sessions
$215
$43/session

10 sessions
$410
$41/session
```

Do not obscure the actual price behind:

```text
Contact for pricing
```

when the product already has configured pricing.

---

# Facility Fees

Whale's marketplace rule:

> Court and facility fees are paid by the learner unless otherwise stated.

Coach profiles should clarify whether:

```text
facility fee included
facility fee not included
```

Do not combine facility fees into coaching prices unless the backend explicitly
states they are included.

---

# Coach Locations

A coach may support:

```text
specific facility
specific court
specific gym
neighborhood
learner-selected facility
coach-selected facility
travel-to-learner
```

Location configuration may include:

```ts
type CoachLocationPreference = {
  locationId?: string;
  travelRadiusKm?: number;
  travelsToLearner: boolean;
  learnerCanChooseFacility: boolean;
};
```

Do not expose a coach's private residential address unless it is explicitly
intended as a public training location.

---

# Location Privacy

Public marketplace display should normally use:

```text
Burnaby, BC
2.3 km away
Central Park Tennis Courts
```

rather than exposing unnecessary precise private location information.

---

# Availability

Coach availability is server-owned.

A coach may configure:

```text
weekly recurring availability
specific blocked dates
vacation periods
specific overrides
```

Example:

```text
Monday
09:00–12:00
14:00–18:00

Tuesday
Unavailable
```

Existing bookings must affect available slots.

The backend must resolve concurrency.

Frontend must not guarantee a slot until booking succeeds.

---

# Availability Display

Coach profile should show a small preview.

Example:

```text
Next available

Mon 6:00 PM
Tue 4:00 PM
Wed 7:00 PM

See all availability
```

Avoid showing an overwhelming weekly calendar directly on the public profile.

---

# Coach Reviews

Reviews must originate from eligible training relationships.

Do not allow arbitrary marketplace visitors to review coaches.

Public reviews may contain:

```text
rating
written review
review tags
training date when appropriate
learner display identity when permitted
```

Do not expose private Whale feedback publicly.

---

# Rating

Coach rating should be backend-calculated.

Do not compute a marketplace-wide canonical rating independently on the device.

Display examples:

```text
4.9
84 reviews
```

Handle:

```text
0 reviews
```

without displaying misleading:

```text
0.0
```

Prefer:

```text
New coach
No reviews yet
```

when appropriate.

---

# Favorites

Learners can favorite coaches.

Favorites are server-owned data.

The UI may optimistically update favorite state if rollback is safe.

Do not use favorite count as a major popularity metric unless product explicitly
adds that concept.

---

# Coach Messaging

Learners should normally message coaches in the context of marketplace
interaction.

Messaging exists for:

```text
pre-booking questions if allowed
booking coordination
facility coordination
schedule discussion
training follow-up
```

Do not evolve messaging into:

```text
public social chat
followers
group communities
feeds
```

unless product requirements change.

---

# Coach No-Show

A learner may report:

```text
Coach didn't show up
```

A report does not automatically establish guilt.

Conceptual process:

```text
report
→ backend processing/review
→ outcome
→ possible penalty/refund
```

Do not implement coach penalty logic in React Native.

---

# Coach Suspension

Possible coach states may include:

```text
verified
action_required
suspended
```

A suspended coach should not remain bookable.

Do not rely only on hiding booking buttons in frontend.

Backend should reject unauthorized booking attempts.

---

# Coach Mode

A verified coach may switch to Coach Mode.

Conceptual learner navigation:

```text
Explore
Favorite
Training
Inbox
Profile
```

Conceptual coach navigation:

```text
Home
Schedule
Inbox
Earnings
Profile
```

Switching local mode does not change authorization.

Example:

```ts
appMode === 'coach';
```

is UI state.

It is not permission proof.

---

# Coach Dashboard

Coach dashboard should prioritize operational information.

Recommended sections:

```text
today's sessions
upcoming sessions
booking requests if applicable
availability status
rating
month earnings
```

Do not make the coach dashboard feel like an enterprise analytics platform.

Keep metrics compact.

---

# Coach Schedule

Support:

```text
day
week
agenda
```

where appropriate.

Clearly distinguish:

```text
booking
available time
blocked time
```

Do not use color as the only state indicator.

---

# Coach Earnings

Coach earnings are server-owned.

Display:

```text
available balance
pending balance
month earnings
transaction list
payout status
```

Possible transaction status:

```text
pending
paid
refunded
adjusted
```

Do not calculate authoritative payout balances in client code.

---

# Marketplace Trust Rules

Never misrepresent:

```text
verification
experience
rating
availability
price
review eligibility
certification
```

Trust is more important than short-term conversion.

Do not add fake urgency such as:

```text
Only 1 coach left!
100 people are viewing this coach!
```

unless such information is real and product-approved.

---

# Marketplace UI Priorities

For learners:

```text
trust
price
location
availability
reviews
booking
```

For coaches:

```text
application status
schedule
bookings
earnings
profile quality
verification
```

---

# Server Authority

The backend is authoritative for:

```text
coach verification
coach status
public eligibility
reviews
ratings
bookings
availability conflicts
earnings
penalties
certification status
```

Frontend should represent these states accurately but must not invent them.

---

# Before Completing Coach Marketplace Work

Verify:

- one account can act as learner and coach
- verification status comes from backend
- private certification files are not exposed
- optional video is truly optional
- playing and coaching experience remain distinct
- price is transparent
- court/facility policy is visible
- search/filter uses appropriate server state
- suspended/unverified coaches cannot accidentally become bookable
- review data comes from eligible training
- rating handles new coaches correctly
- availability is not assumed final until booking succeeds
- coach mode does not grant permissions
- earnings remain backend-authoritative

```

```
