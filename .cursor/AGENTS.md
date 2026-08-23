# AGENTS.md

## Project Overview

**Whale** is a mobile-first C2C sports coaching marketplace built with React Native.

The product connects **learners** with qualified **coaches** for short, bookable sports-training sessions. The initial supported sports are:

- Fitness / Personal Training
- Tennis
- Pickleball

A user can be a learner, a coach, or both. Do not model learner and coach as permanently separate accounts. A learner may later apply to become a coach, and a coach may also book another coach as a learner.

The core marketplace experience is:

1. Discover nearby coaches.
2. Filter by sport, price, skill level, distance, rating, availability, and certification.
3. Review coach profiles, experience, certifications, locations, availability, pricing, and reviews.
4. Book a minimum 1-hour training session or purchase a multi-session package.
5. Pay for training through the app.
6. Message the coach around an active or upcoming booking.
7. Track upcoming, completed, cancelled, and packaged sessions.
8. Leave a verified review after an eligible completed session.

Coach onboarding includes qualification/certification submission and validation before the coach can accept bookings. A coach may optionally upload a playing or training video.

Learners are responsible for court and facility fees unless a booking explicitly states otherwise.

Whale should feel trustworthy, simple, modern, calm, and professional. It is a service marketplace, not a social network.

---

## Primary Product Principles

When implementing product behavior, prioritize:

1. Trust and coach verification
2. Fast coach discovery
3. Clear pricing
4. Location and availability
5. Simple booking
6. Transparent fees and policies
7. Reliable communication
8. Reviews from real training sessions
9. Repeat bookings and session packages
10. Clear learner/coach role switching

Avoid adding social-media mechanics such as followers, public feeds, post likes, or engagement-driven content unless explicitly requested.

---

## Technology Stack

Use the following stack unless a task explicitly requires otherwise:

- **React Native**
- **TypeScript**
- **Tailwind CSS-style utilities for React Native**
- **TanStack React Query** (`@tanstack/react-query`) for server state
- **Zustand** for local/global client state
- **React Native Vector Icons** for icons

Do not introduce a competing state-management or data-fetching framework without a clear technical reason.

---

## Package Expectations

Prefer the following libraries/patterns:

```txt
react-native
@tanstack/react-query
zustand
react-native-vector-icons
```

For Tailwind-style React Native styling, use the Tailwind integration already configured in the repository. Do not add a second utility-style framework.

If no Tailwind React Native implementation has been chosen yet, prefer **NativeWind** unless project requirements say otherwise.

---

## TypeScript Rules

Write new application code in TypeScript.

Prefer:

```ts
interface Coach {
  id: string;
  firstName: string;
  lastName: string;
  rating: number;
}
```

or type aliases when unions/composition are more appropriate.

Avoid:

- `any`
- unsafe type assertions
- duplicate API/domain types scattered across screens
- untyped navigation params
- untyped query responses

Use `unknown` at external boundaries when the type is not known, then validate or narrow it.

---

## Architecture

Prefer feature/domain-oriented organization instead of grouping the entire application only by technical file type.

Suggested structure:

```txt
src/
  app/
    navigation/
    providers/
    config/

  features/
    auth/
    onboarding/
    explore/
    coaches/
    favorites/
    bookings/
    training/
    inbox/
    reviews/
    payments/
    profile/
    coach-application/
    coach-dashboard/

  components/
    common/
    layout/

  services/
    api/

  stores/

  hooks/

  utils/

  constants/

  types/

  assets/
```

Feature-specific components, hooks, queries, mutations, and types should normally stay inside the relevant feature.

Only move a component into shared/global directories when it is genuinely reused across multiple domains.

---

## State Management Rules

### React Query = Server State

Use TanStack React Query for data owned by or synchronized with the backend.

Examples:

- Coach search results
- Coach profiles
- Favorites from the backend
- Availability
- Bookings
- Training history
- Reviews
- Messages fetched from the API
- Certification status
- Coach earnings
- User profile data

Use query keys consistently.

Example:

```ts
export const coachKeys = {
  all: ['coaches'] as const,
  lists: () => [...coachKeys.all, 'list'] as const,
  list: (filters: CoachFilters) => [...coachKeys.lists(), filters] as const,
  details: () => [...coachKeys.all, 'detail'] as const,
  detail: (coachId: string) => [...coachKeys.details(), coachId] as const,
};
```

Do not copy React Query response data into Zustand simply to make it globally accessible.

Prefer query invalidation or cache updates after mutations.

Example:

```ts
queryClient.invalidateQueries({
  queryKey: bookingKeys.all,
});
```

Use optimistic updates only when rollback behavior is clear and the UX benefits from it.

---

### Zustand = Client/Application State

Use Zustand for client-owned state that is not primarily persisted by the backend.

Good examples:

- Current learner/coach UI mode
- Temporary onboarding progress
- Draft filter state
- App-level UI preferences
- Temporary booking-flow state before submission
- Locally selected location before it is saved

Avoid using one giant global store.

Prefer small domain-specific stores.

Example:

```ts
interface AppModeState {
  mode: 'learner' | 'coach';
  setMode: (mode: 'learner' | 'coach') => void;
}
```

Do not store API loading/error state manually in Zustand when React Query already owns it.

---

## API Layer

Keep API/network logic outside screen components.

Prefer:

```txt
features/coaches/api/getCoaches.ts
features/coaches/api/getCoach.ts
features/bookings/api/createBooking.ts
```

or an equivalent domain API structure.

Screens should consume hooks such as:

```ts
useCoach(coachId);
useCoaches(filters);
useCreateBooking();
```

rather than constructing HTTP requests directly.

Handle serialization, authentication headers, and API errors in the service/API layer.

---

## React Query Conventions

Queries should expose stable, domain-focused hooks.

Example:

```ts
export function useCoach(coachId: string) {
  return useQuery({
    queryKey: coachKeys.detail(coachId),
    queryFn: () => getCoach(coachId),
    enabled: Boolean(coachId),
  });
}
```

Mutations should invalidate only the data that can actually become stale.

Examples:

- Favorite coach -> invalidate/update favorites and affected coach/list cache
- Create booking -> invalidate bookings, availability, package/session data
- Submit review -> invalidate coach reviews, coach rating, training detail
- Update availability -> invalidate coach availability/schedule

Do not globally invalidate the entire query cache after every mutation.

---

## Styling and Design Tokens

The design source of truth uses the following colors:

```css
--color-primary: #101e5a;
--color-secondary: #5d80b6;
--color-bg-main: #f7f8f9;
--color-bg-surface: #ffffff;
--color-text-main: #101e5a;
--color-text-muted: #5d80b6;
--color-text-on-dark: #ffffff;
--color-border-light: #acbdd3;
--color-border-dark: #cbc6c3;
```

Map these values into the Tailwind/NativeWind theme instead of repeatedly using raw hex values throughout components.

Example semantic names:

```txt
primary
secondary
background
surface
text-primary
text-muted
border-light
border-strong
```

Prefer semantic tokens over hard-coded colors.

---

## UI Design Direction

Use a clean, spacious, mobile-native design:

- Strong information hierarchy
- Generous whitespace
- Large readable titles
- Clear primary CTA
- Minimal borders
- Subtle surfaces
- Bottom sheets for secondary choices
- Native-feeling lists and forms
- Predictable navigation

Typical spacing:

```txt
4 / 8 / 12 / 16 / 20 / 24 / 32
```

Typical page horizontal padding:

```txt
20px
```

Typical radii:

```txt
Card:   12-16
Button: 10-14
Input:  10-12
```

Do not introduce excessive gradients, glassmorphism, neon colors, or heavy shadows.

---

## Shared UI Components

Reuse existing Whale components in `src/components` before creating new ones.

Build UI with React Native primitives and NativeWind. Do not add `@toss/tds-react-native`.

Prefer shared project components for:

- Buttons
- Inputs
- Checkboxes
- Radio controls
- Switches
- List rows
- Dialogs
- Bottom sheets
- Badges
- Toasts
- Tabs
- Segmented controls
- Loading/progress states

Do not create a custom replacement solely to change trivial styling.

---

## Icons

Use React Native Vector Icons:

https://oblador.github.io/react-native-vector-icons/

Prefer one primary icon family per interface area for visual consistency.

Suitable families include:

- Ionicons
- MaterialCommunityIcons
- MaterialIcons
- Feather

Suggested mappings:

```txt
Explore       -> compass-outline
Favorite      -> heart-outline / heart
Training      -> calendar-outline
Inbox         -> chatbubble-outline
Profile       -> person-outline
Location      -> location-outline
Search        -> search
Filter        -> options-outline
Notification  -> notifications-outline
Settings      -> settings-outline
Help          -> help-circle-outline
Privacy       -> lock-closed-outline
Certification -> shield-checkmark-outline
Video         -> videocam-outline
Upload        -> cloud-upload-outline
Fitness       -> dumbbell
Tennis        -> tennis
```

Do not use emoji as functional icons.

---

## Main Navigation

Learner mode uses five bottom tabs:

```txt
Explore
Favorite
Training
Inbox
Profile
```

The **Explore** tab is the primary post-login landing page.

Coach mode can use a coach-focused navigation model such as:

```txt
Home
Schedule
Inbox
Earnings
Profile
```

Keep learner and coach mode transitions explicit and understandable.

---

## Authentication and Onboarding

On the first successful login/registration, guide a new user through onboarding.

The initial role question asks whether the user wants to:

- Learn
- Coach

This is not a permanent account-type choice.

### Learner onboarding should collect

- Sports of interest
- Playing/training experience
- Skill level
- Improvement goals
- Location/preferred training radius

### Coach onboarding should collect

- Sports coached
- Playing experience
- Coaching experience
- Certification details
- Certification evidence/upload
- Optional training/playing video
- Coach profile description
- Skill levels coached
- Specialties
- Preferred locations
- Hourly price
- Optional 5/10-session packages
- Availability

A coach must not become publicly bookable until required certification validation is complete.

---

## Coach Verification

Coach certification is a core trust feature.

Support statuses such as:

```ts
type CertificationStatus =
  | 'not_submitted'
  | 'under_review'
  | 'verified'
  | 'action_required'
  | 'expired';
```

Do not expose sensitive uploaded certification documents publicly.

Public coach profiles may show verified certification names and issuing organizations where appropriate.

Do not call a coach verified unless backend state explicitly says the verification is complete.

---

## Explore Experience

Explore is the primary marketplace screen.

It should support:

- Current/preferred location
- Search
- Sport filters
- Additional filters
- Nearby coaches
- Recommended coaches
- Top-rated coaches
- Available coaches

Initial sports:

```ts
type Sport = 'fitness' | 'tennis' | 'pickleball';
```

Filters should be represented as structured state rather than scattered booleans.

Example:

```ts
interface CoachFilters {
  sport?: Sport;
  minPrice?: number;
  maxPrice?: number;
  levels?: SkillLevel[];
  maxDistanceKm?: number;
  minRating?: number;
  verifiedOnly?: boolean;
  availableDate?: string;
}
```

Keep filters serializable so they can map cleanly to API query parameters and React Query keys.

---

## Coach Profile Requirements

A coach profile should make these facts easy to find:

- Identity/profile photo
- Verified coach status
- Sports coached
- Rating and review count
- Playing experience
- Coaching experience
- Coaching specialties
- Certifications
- Price per hour
- Package pricing
- Preferred locations
- Distance from learner when available
- Availability
- Optional coach video
- Competition history/awards
- Reviews

Primary actions:

```txt
Book training
Message
Favorite
```

Do not hide price or verification information behind secondary screens.

---

## Booking Rules

Minimum training duration is **1 hour**.

A booking may be:

- Single session
- Part of a 5-session package
- Part of a 10-session package

Packages should track:

- Purchased session count
- Completed session count
- Scheduled session count
- Remaining session count

Do not require all package sessions to be scheduled during purchase unless the product requirements explicitly change.

Typical booking flow:

```txt
Coach Profile
-> Select package/session
-> Select date/time
-> Select training location
-> Review booking
-> Payment
-> Confirmation
```

---

## Facility and Court Fee Rule

The learner is responsible for court/facility fees unless explicitly stated otherwise.

This must be visible in relevant UI, including:

- Coach profile/location details
- Booking location selection
- Checkout/booking summary
- Booking confirmation
- Training detail

Recommended copy:

> Court and facility fees are paid separately by the learner unless otherwise stated.

Do not bury this rule only in Terms of Service.

---

## Booking Statuses

Model booking status explicitly.

Example:

```ts
type BookingStatus =
  | 'requested'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'coach_no_show'
  | 'learner_no_show'
  | 'refunded';
```

Do not infer important booking status from UI timestamps alone.

---

## No-Show and Penalty Behavior

Whale supports penalties for coach no-shows.

The UI should allow a learner to report that a coach did not attend an eligible booking.

Do not implement penalty decisions solely in the client.

The backend must remain authoritative for:

- No-show verification
- Penalty application
- Refund eligibility
- Coach standing
- Account restrictions

The client should display backend-provided status and next actions.

---

## Reviews

Only users with an eligible completed booking should be allowed to submit a coach review.

Review data can include:

- 1-5 star rating
- Review text
- Structured feedback tags
- Optional private feedback to Whale

Suggested feedback tags:

```txt
Knowledgeable
Friendly
Clear explanations
On time
Well prepared
Good for beginners
Great technique feedback
```

Do not allow arbitrary public reviews without a corresponding eligible training relationship.

---

## Favorites

Favorites should normally be backend-backed server state so they remain synchronized across devices.

Use React Query for favorite lists and favorite mutations.

For responsive UI, an optimistic cache update is acceptable if rollback is implemented correctly.

---

## Training Tab

The Training feature should support:

- Upcoming sessions
- Training history
- Package progress
- Session details
- Rescheduling when allowed
- Cancellation when allowed
- Review prompts
- Repeat booking

For packages, prominently show remaining sessions.

Example:

```txt
3 of 5 completed
2 sessions remaining
```

---

## Inbox and Messaging

Inbox can contain:

- Coach/learner conversations
- Whale support/admin messages
- Booking-related system updates

Messaging exists mainly for training coordination, not social networking.

Whenever possible, associate a conversation with the relevant booking or coach relationship.

Do not fake real-time status such as `online` unless the backend actually supports presence.

For real-time messaging, use the project's established WebSocket/realtime mechanism. React Query should still handle initial conversation/history fetching and cache synchronization where appropriate.

---

## Profile

Learner profile should include access to:

- Personal information
- My reviews
- Training preferences
- Payment methods
- Notifications
- Become a coach
- Account settings
- Help/support
- Safety/reporting
- Privacy
- Terms
- Logout

Once approved as a coach, the same account should expose coach-related controls such as:

- Coach dashboard
- Public coach profile
- Pricing
- Availability
- Certification
- Earnings/payout settings

---

## Loading States

Prefer skeletons for content-heavy loading states.

Use skeletons for:

- Coach cards
- Coach detail
- Training lists
- Profile content
- Search results

Use small activity indicators for scoped operations such as submitting a form or processing a button action.

Avoid unnecessary full-screen blocking spinners.

---

## Error Handling

Do not display raw backend/network exceptions to end users.

Map technical failures to clear user-facing states.

Examples:

```txt
Something went wrong.
Try again.
```

```txt
We couldn't access your location.
Enter a location manually.
```

```txt
Payment couldn't be completed.
Try another payment method.
```

Keep useful technical details available to logging/observability without exposing them in product copy.

---

## Forms

Use explicit labels, validation, and error messages.

Do not depend on placeholder text as the only field label.

Prefer schema-based validation if the project already includes a validation library.

Form submission should:

1. Validate locally where appropriate.
2. Disable duplicate submissions while the mutation is pending.
3. Display actionable errors.
4. Use backend response as the source of truth after success.

---

## Accessibility

Implement accessibility as a normal requirement.

- Touch targets should be approximately 44x44 or larger.
- Icons used as buttons must have accessible labels.
- State must not be communicated only by color.
- Maintain strong text contrast.
- Support dynamic text reasonably.
- Associate form errors with fields.
- Avoid tiny secondary text.

---

## Performance

For lists of coaches, messages, reviews, and training sessions:

- Use `FlatList`/optimized React Native list components.
- Provide stable keys.
- Avoid unnecessary inline object creation in heavily rendered list rows when it becomes measurable.
- Paginate large server datasets.
- Use React Query infinite queries for cursor/page-based feeds when appropriate.
- Do not fetch all historical data upfront.

Images should use appropriately sized remote assets and sensible caching.

---

## Component Guidelines

Prefer reusable components such as:

```txt
CoachCard
CoachAvatar
VerifiedCoachBadge
SportChip
RatingSummary
PriceDisplay
AvailabilityChip
LocationRow
TrainingCard
PackageProgressCard
BookingSummaryCard
ReviewCard
CertificationCard
EmptyState
SectionHeader
SearchField
FilterChip
ProfileMenuRow
NotificationRow
MessageThreadRow
```

Do not make a component generic before there are actual reuse requirements.

Avoid one massive screen component containing API calls, business logic, navigation logic, and all rendering in one file.

---

## Naming

Use explicit domain names.

Prefer:

```txt
CoachProfileScreen
useCoachAvailability
createBooking
BookingSummaryCard
CoachCertificationStatus
```

Avoid vague names such as:

```txt
DataScreen
InfoCard
handleThing
fetchData
store2
```

Functions should normally describe actions.

Boolean names should read naturally:

```ts
isVerified;
isFavorite;
canReview;
hasRemainingSessions;
```

---

## Navigation

Use typed navigation params.

Pass IDs through navigation rather than entire mutable backend entities when possible.

Prefer:

```ts
navigation.navigate('CoachProfile', {
  coachId: coach.id,
});
```

Then load/resolve canonical coach data through React Query.

This reduces stale cross-screen data.

---

## Security and Privacy

Treat these as sensitive:

- Identity information
- Certification documents
- Payment information
- Exact private locations
- Private messages
- Authentication/session credentials

Never log access tokens, refresh tokens, payment card data, or uploaded identity/certification documents.

Do not persist secrets in Zustand or unsecured local storage.

The client must not be authoritative for permissions, verification, payments, penalties, booking ownership, or review eligibility.

Server-side authorization is required for protected actions.

---

## Testing Expectations

For business-critical logic, add tests around:

- Booking eligibility
- Package/session remaining calculations
- Role/mode switching
- Coach verification UI states
- Filter serialization
- Query key behavior
- Review eligibility UI
- Cancellation/refund state rendering

Prefer testing user-visible behavior over implementation details.

Do not heavily snapshot complex screens when targeted assertions provide more value.

---

## Agent Rules

When working in this repository:

1. Read nearby code before introducing a new pattern.
2. Reuse existing components and design tokens.
3. Keep server state in React Query.
4. Keep client-owned cross-screen state in small Zustand stores.
5. Keep ephemeral component state local with React hooks.
6. Do not move React Query data into Zustand without a concrete reason.
7. Keep API calls out of presentation components.
8. Preserve strict TypeScript typing.
9. Prefer domain-oriented files and names.
10. Do not add large dependencies when the existing stack already solves the problem.
11. Use React Native Vector Icons instead of emoji UI icons.
12. Reuse existing Whale UI components before creating new primitives.
13. Use semantic Tailwind theme tokens instead of scattered hex values.
14. Respect learner/coach dual-role behavior.
15. Do not allow unverified coaches to appear bookable unless explicitly supported by backend state.
16. Keep the minimum booking duration at 1 hour unless requirements change.
17. Clearly communicate learner responsibility for court/facility fees.
18. Treat reviews as tied to eligible completed bookings.
19. Treat no-show penalties and refunds as backend-authoritative.
20. Maintain accessible loading, error, empty, disabled, and success states.
21. Before creating a new shared abstraction, confirm that there is actual reuse.
22. Do not redesign established UI patterns without a product requirement.
23. Keep screens focused and extract substantial domain logic into hooks/services.
24. Do not silently change product/business rules while refactoring UI code.

---

## Source of Truth Priority

When instructions conflict, use this priority:

1. Explicit current task requirements
2. Existing repository architecture and established patterns
3. This `AGENTS.md`
4. General framework conventions

Do not change backend contracts or business rules simply to make frontend implementation easier.

---

## Product Summary

Whale is a **C2C marketplace for local sports training**. Learners discover and book qualified coaches for Fitness, Tennis, and Pickleball, starting with a minimum one-hour session. Coaches apply by submitting certifications for validation, then configure their profile, pricing, locations, and availability. Learners can book single sessions or packages, message coaches, track training, favorite coaches, and leave verified post-training reviews. Coach no-shows can result in penalties, and learners normally pay any required court or facility fees separately. A single Whale account can operate as both learner and coach.
