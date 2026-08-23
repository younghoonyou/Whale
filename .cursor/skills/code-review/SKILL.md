# Whale Code Review Skill

````md
---
name: code-review
description: >
  Whale-specific code review and completion gate. Use when reviewing a PR,
  reviewing generated code, refactoring a feature, checking implementation
  quality, or before declaring a task complete. Review architecture, React
  Native conventions, React Query/Zustand ownership, marketplace rules,
  booking safety, forms, accessibility, security, and test coverage.
---

# Whale Code Review

Review Whale code for correctness, maintainability, architecture, product
integrity, mobile UX, and marketplace safety.

Do not only review syntax.

A feature is not complete merely because:

```text
it compiles
the happy path renders
the API returns 200
```
````

Review whether it behaves correctly as part of Whale.

---

# Review Priority

Prioritize findings in this order:

1. security
2. payment/booking integrity
3. authorization
4. data correctness
5. marketplace trust
6. state ownership
7. functional bugs
8. user experience
9. accessibility
10. maintainability
11. performance
12. stylistic cleanup

Do not bury a payment or authorization defect beneath formatting comments.

---

# Finding Severity

Classify meaningful findings when useful.

## Critical

Examples:

```text
payment can execute twice
user can book as an unverified coach
private certification URL exposed
authorization bypass
another user's booking can be modified
raw card data stored locally
```

## High

Examples:

```text
package sessions decrement incorrectly
booking timezone incorrect
review allowed without completed booking
coach suspension ignored
React Query cache produces materially stale booking state
```

## Medium

Examples:

```text
duplicate server state in Zustand
missing error handling
incorrect empty state
form validation mismatch
broken accessibility on key flow
```

## Low

Examples:

```text
minor duplication
weak naming
small component organization issue
```

Do not label cosmetic preferences as critical defects.

---

# Architecture Review

Check repository conventions first.

Do not recommend replacing established architecture unless there is a concrete
problem.

Verify separation:

```text
UI
→ hooks
→ API/domain layer
→ backend
```

Avoid:

```text
screen component
→ raw axios everywhere
```

---

# React Query Review

Server-owned data should live in TanStack React Query.

Check whether these were incorrectly copied into Zustand:

```text
coaches
coach profiles
reviews
favorites
bookings
training history
packages
availability
messages
certifications
earnings
notifications
user profile
```

Flag duplicate sources of truth.

---

# Query Key Review

Check:

- stable query-key factories
- IDs included where needed
- filters included where needed
- no authentication token inside keys
- invalidation targets the correct resources
- excessive global invalidation avoided

Example issue:

```ts
queryClient.invalidateQueries();
```

after every mutation.

Prefer scoped invalidation.

---

# Mutation Review

For every mutation check:

```text
loading behavior
duplicate submission protection
error behavior
success behavior
cache update/invalidation
navigation after success
rollback if optimistic
```

Pay special attention to:

```text
booking
payment
cancellation
reschedule
review
coach application
certification
favorite
package usage
```

---

# Zustand Review

Zustand should contain client-owned shared state only.

Good candidates:

```text
onboarding draft
booking draft
selected app mode
Explore filters
local preferences
```

Bad candidates:

```text
coach API records
bookings
messages
reviews
training history
certifications
```

Check stores for appropriate reset behavior.

---

# Logout Review

On logout ensure temporary/persisted client state does not leak between users.

Check:

```text
onboarding draft
booking draft
user mode
user-specific filters where appropriate
cached sensitive queries
local session-dependent values
```

Follow auth architecture for React Query cache cleanup.

---

# React Native Review

Look for web-only mistakes.

Flag unsupported patterns such as:

```text
div
span
window
document
localStorage
CSS pseudo-selectors
hover-only interaction
```

unless the project explicitly targets React Native Web.

---

# List Review

For potentially large lists, verify appropriate use of:

```text
FlatList
SectionList
```

Examples:

```text
coach results
reviews
messages
notifications
training history
```

Flag unbounded:

```tsx
<ScrollView>
  {largeData.map(...)}
</ScrollView>
```

---

# Key Review

Do not use array indexes as list keys when stable IDs exist.

Bad:

```tsx
key = { index };
```

Preferred:

```tsx
key={coach.id}
```

or `keyExtractor`.

---

# Component Review

Check for excessively large components.

Potential extraction signals:

```text
multiple unrelated responsibilities
repeated UI patterns
large nested render logic
domain logic mixed into JSX
```

Do not demand component extraction merely based on line count.

Keep abstractions purposeful.

---

# Styling Review

Whale uses its design tokens.

Flag repeated hardcoded values such as:

```tsx
color: '#101e5a';
```

when a shared token/class exists.

Brand source of truth:

```text
Primary        #101e5a
Secondary      #5d80b6
Main BG        #f7f8f9
Surface        #ffffff
Text Main      #101e5a
Text Muted     #5d80b6
Border Light   #acbdd3
Border Strong  #cbc6c3
```

---

# Shared UI Review

Where appropriate, verify existing Whale components in `src/components` were considered before creating new generic primitives.

Do not add or use `@toss/tds-react-native`.

---

# Icons Review

Functional icons should use React Native Vector Icons.

Flag emoji used as functional UI controls.

Example bad:

```text
❤️
⚙️
📍
```

when these act as buttons/icons.

Decorative emoji is a separate product decision.

---

# Product Role Review

Whale uses one account for learner and coach functionality.

Flag architecture that creates:

```text
separate learner account
separate coach account
```

for the same user unless backend requirements explicitly demand that model.

---

# Coach Verification Review

Check public coach status.

A coach must not receive:

```text
Verified Coach
```

based only on:

```text
certificate uploaded
application submitted
profile complete
```

Backend status must be:

```text
verified
```

---

# Coach Visibility Review

Check that frontend does not incorrectly make:

```text
under-review
suspended
action-required
```

coaches bookable.

Backend remains authoritative.

---

# Certification Security Review

Ensure code does not expose:

```text
private document URLs
storage keys
internal verification notes
sensitive validation metadata
```

on public profiles.

---

# Coach Video Review

Training/playing video is optional.

Flag forms that require:

```text
video !== null
```

before application submission unless product requirements change.

---

# Experience Review

Playing experience and coaching experience must not be conflated.

Flag UI/API transformations that incorrectly combine them.

---

# Booking Review

Booking code is high risk.

Verify:

```text
minimum duration >= 60 minutes
selected coach exists
selected sport exists
selected slot exists
location requirements met
availability revalidated by backend
duplicate submission prevented
timezone handled correctly
server remains authoritative
```

---

# Booking State Review

Prefer explicit state.

Potential statuses:

```text
requested
confirmed
completed
cancelled
coach_no_show
learner_no_show
refunded
```

Flag large combinations of booleans such as:

```ts
isBooked;
isDone;
isCancelled;
isRefund;
isNoShow;
```

when they can produce impossible states.

---

# Availability Review

Displayed availability is not guaranteed.

Check code handles:

```text
slot became unavailable
conflicting simultaneous booking
backend conflict response
```

User should receive actionable feedback.

---

# Package Review

Package entitlement and booking are different.

Flag logic where purchasing:

```text
5 sessions
```

immediately creates five bookings without an explicit requirement.

Check:

```text
remaining sessions server-authoritative
package associated with correct coach
package associated with correct sport
session consumption follows backend rules
```

---

# Financial Review

Never use JavaScript floating-point calculations as authoritative money logic.

Flag:

```ts
const total = price * 0.12;
```

for authoritative financial transactions if price uses floating-point dollars.

Prefer backend totals or integer minor currency units.

UI may format backend-provided totals.

---

# Payment Review

Critical checks:

```text
no raw card data stored
no card data logged
no duplicate payment submission
no false success before provider/backend confirmation
payment errors handled
booking/payment consistency considered
```

---

# Facility Fee Review

Whale rule:

```text
Court and facility fees are paid separately by the learner unless otherwise stated.
```

Check this is visible where relevant:

```text
coach profile
booking location
summary/checkout
confirmation
training detail
```

Do not conflate facility cost with coaching cost.

---

# Cancellation Review

Cancellation policy should be server/config driven.

Flag arbitrary frontend-only constants such as:

```ts
const FREE_CANCEL_HOURS = 24;
```

unless backed by explicit product configuration.

Check refund estimate behavior when relevant.

---

# No-Show Review

Reporting and adjudication are different.

Flag frontend code that directly does:

```text
report coach
→ immediately suspend coach
```

Penalty decisions belong to backend/business processes.

---

# Review Eligibility Review

A review should normally require an eligible completed training.

Flag logic that allows:

```text
any logged-in user
```

to review any coach.

Frontend visibility helps UX.

Backend must enforce eligibility.

---

# Form Review

For every important form verify:

```text
labels
required/optional accuracy
validation
server validation
field errors
loading state
duplicate prevention
keyboard type
accessibility
```

---

# Price Form Review

Check:

```text
positive number
backend-supported range
currency explicit
money representation safe
```

Do not confuse:

```text
hourly rate
booking price
package total
```

---

# Availability Form Review

Check intervals:

```text
start < end
no obvious overlap
correct timezone/day
```

Backend must also validate.

---

# Error Handling Review

Flag:

```ts
.catch(() => {})
```

on user-impacting operations.

User-triggered failures should be represented.

Avoid displaying raw:

```text
AxiosError
HTTP 500
stack trace
SQL error
```

to users.

---

# Loading Review

Ensure fetched content does not briefly render incorrect empty state before
query completion.

Prefer skeletons for server-backed content.

Mutation buttons need progress state.

---

# Empty State Review

Check important screens have intentional empty states:

```text
Favorites
Training
Inbox
Notifications
Reviews
Earnings
Coach search
```

Avoid generic:

```text
No data
```

---

# Accessibility Review

Key checks:

```text
44x44-ish touch target
accessible labels
screen-reader roles
selected states
error communication
sufficient contrast
large text resilience
```

Icon-only controls are especially important.

Examples:

```text
Favorite
Back
Filter
Notifications
Send
Upload
Delete
```

---

# Navigation Review

Prefer route parameters containing stable identifiers.

Good:

```ts
{
  coachId;
}
```

Potentially problematic:

```ts
{
  entireCoachObject;
}
```

when the destination should use authoritative server state.

Check route params are typed.

---

# Security Review

Never trust frontend state for authorization.

Check sensitive actions rely on backend authorization.

Examples:

```text
coach-only actions
booking ownership
review ownership
payment ownership
certification ownership
profile changes
earnings
```

Frontend hiding a button is not security.

---

# Logging Review

Do not log:

```text
access tokens
refresh tokens
passwords
payment-card information
private certification URLs
sensitive identity documentation
```

Be cautious with logging API request bodies.

---

# TypeScript Review

Flag unnecessary:

```ts
any
as unknown as SomeType
```

especially around API responses and financial/domain models.

Prefer validated/typed boundaries.

Type assertions should not be used to hide incorrect data contracts.

---

# Domain Enum Review

Prefer domain unions/enums.

Good:

```ts
type BookingStatus = 'confirmed' | 'completed' | 'cancelled';
```

Avoid magic strings scattered across screens.

---

# Date/Timezone Review

Check booking and availability code carefully.

Common defects:

```text
UTC treated as local
local treated as UTC
date-only strings shifted by timezone
DST errors
manual string concatenation
```

Use established date utilities and explicit timezone semantics.

---

# Testing Review

Ask whether changed behavior has sufficient test coverage.

High-value test areas:

```text
booking
payment
packages
coach verification
availability
reviews
no-show
auth state
store reset
forms
```

A bug fix should generally include a regression test when practical.

---

# Code Duplication Review

Look for duplicated domain logic.

Examples:

```text
price formatting repeated in 6 screens
verification calculation repeated
booking status labels repeated
sports labels repeated
facility fee wording repeated
```

Prefer centralized utilities/config/components.

Do not abstract one-off trivial code unnecessarily.

---

# Performance Review

Check practical React Native concerns.

Examples:

```text
large lists
unnecessary rerenders
expensive calculations inside render
huge images
repeated network calls
unstable query keys
```

Do not recommend premature memoization everywhere.

---

# Review Output Format

When reviewing code, prioritize concrete issues.

Preferred format:

```text
[High] Package balance can decrement twice
File: src/...

The mutation updates local remainingSessions and then refetches the backend
value. If the server has already decremented it, the temporary local update can
display an incorrect value.

Recommendation:
Remove client-side entitlement accounting and use the mutation response/query
refresh as the authoritative value.
```

Include:

```text
severity
location
problem
why it matters
recommended correction
```

Do not flood reviews with insignificant formatting comments.

---

# Completion Gate

Before declaring a Whale feature complete, verify:

## Architecture

- React Query owns server state
- Zustand owns shared client state only
- no duplicate source of truth
- API calls are not scattered through UI

## React Native

- no accidental web-only APIs
- safe area considered
- keyboard considered
- large lists virtualized where appropriate

## Design

- Whale tokens used
- existing Whale components reused where appropriate
- Vector Icons used consistently
- loading/error/empty states present

## Marketplace

- learner and coach share one user account
- verification status accurate
- optional video remains optional
- private certification data protected
- coach availability accurate

## Booking

- one-hour minimum respected
- timezone correct
- duplicate submission prevented
- availability conflicts handled
- package logic backend-authoritative
- facility fees communicated

## Trust

- reviews require eligibility
- ratings are not fabricated
- no-show reporting does not directly apply punishment
- suspended/unverified coaches are not incorrectly bookable

## Forms

- validation matches backend
- server errors handled
- field labels exist
- accessibility considered

## Security

- authorization is backend-enforced
- secrets/tokens not logged
- payment data not stored unsafely

## Testing

- important behavior covered
- regressions tested when appropriate
- critical flows include failure cases

Do not declare completion until meaningful issues found by this checklist are
addressed or explicitly documented.

```

```
