# Forms Validation Skill

````md
---
name: forms-validation
description: >
  Form architecture and validation rules for Whale React Native. Use when
  implementing onboarding forms, coach applications, certification uploads,
  profile editing, pricing, availability, booking forms, reviews, account
  settings, authentication inputs, or any user-submitted data.
paths:
  - '**/*.tsx'
  - '**/*Form.ts'
  - '**/*Form.tsx'
  - '**/*Schema.ts'
  - '**/*Schema.tsx'
  - '**/*validation*.ts'
---

# Whale Forms and Validation

Forms should be:

- clear
- strongly typed
- accessible
- resilient
- easy to complete on mobile
- explicit about errors
- safe against duplicate submission

Do not create long forms with all fields on one screen when a progressive flow
is more understandable.

---

# Source of Truth

Validation exists at multiple layers.

Use:

```text
UI validation
→ immediate user feedback

Client domain validation
→ prevent obviously invalid submissions

Backend validation
→ authoritative business validation
```
````

Never assume frontend validation provides security.

Backend must validate all important business rules.

---

# Form Library

Use the form library already installed in the repository.

If React Hook Form is already installed, prefer it.

Do not introduce another form framework unnecessarily.

Use the schema-validation library already standardized by the repository.

If Zod is used, keep schema definitions strongly typed and reusable.

---

# Basic Structure

Prefer:

```text
Screen
  ↓
Form Hook
  ↓
Validation Schema
  ↓
Submit Handler
  ↓
Mutation Hook
  ↓
API
```

Do not mix raw HTTP calls and field-validation logic throughout JSX.

---

# Form State vs Zustand

Temporary state within a single form belongs in form state.

Do not use Zustand for every text field.

Use Zustand only when an unfinished workflow spans multiple screens and must
retain draft data.

Example:

```text
Coach application:
Step 1
Step 2
Step 3
Step 4
```

may store cross-screen draft state.

A simple Profile Name form should not.

---

# Labels

Every field needs a visible or accessible label.

Good:

```text
Hourly rate
[$45        ]
```

Bad:

```text
[$45 hourly rate...]
```

where placeholder is the only label.

Placeholders are hints, not labels.

---

# Required Fields

Clearly indicate required fields.

Do not mark optional fields as required.

Example:

```text
Training video
Optional
```

Coach video must remain optional.

---

# Error Placement

Show errors close to the affected field.

Example:

```text
Hourly rate

[ abc ]

Enter a valid hourly rate.
```

Do not display all field-level errors only as a generic toast.

A toast may supplement but should not replace field-specific feedback.

---

# Error Copy

Use human-readable messages.

Prefer:

```text
Enter your email address.
Enter a valid email address.
Choose at least one sport.
Hourly rate must be greater than $0.
Certificate expiration date must be after the issue date.
```

Avoid:

```text
VALIDATION_ERROR_EMAIL_INVALID
SchemaError
Invalid enum value
HTTP 422
```

---

# Submission

Prevent unsafe duplicate submissions.

While a mutation is running:

```text
disable or protect submit
show loading state
preserve form values
```

Especially important for:

```text
registration
booking
payment
coach application
certification submission
review submission
cancellation
```

---

# Server Validation Errors

Backend validation errors must be handled.

Where possible map server field errors back to the corresponding form field.

Example backend response:

```json
{
  "field": "certificateNumber",
  "message": "Certificate number already exists"
}
```

Display near:

```text
Certificate number
```

If the error cannot be mapped, show a clear screen/form-level error.

---

# Authentication Forms

Typical fields:

```text
first name
last name
email
password
```

Email rules:

- trim whitespace
- lowercase for comparison if backend architecture expects this
- use email keyboard
- disable auto-capitalization

Do not silently alter passwords.

Password requirements should match backend policy exactly.

Do not invent stricter password rules in the frontend.

---

# Name Inputs

Names vary globally.

Do not enforce ASCII-only names.

Do not assume names:

- contain only English characters
- have exactly two parts
- cannot contain spaces
- cannot contain hyphens
- cannot contain apostrophes

Support international names.

---

# Onboarding Forms

Onboarding should use progressive steps.

Potential learner data:

```text
role
sport
experience
skill level
goals
location
travel distance
```

Persist draft progress only when useful.

Do not write the profile to backend after every minor tap unless the API is
explicitly designed for partial onboarding persistence.

---

# Role Selection

Possible onboarding choice:

```text
I want to learn
I want to coach
```

This does not permanently restrict the account.

Validate selection before continuing.

---

# Sport Selection

Initial sports:

```text
Fitness
Tennis
Pickleball
```

Use stable IDs/enum values.

Do not submit visible labels as business identifiers when the API expects IDs.

Good:

```ts
sport: 'tennis';
```

Avoid:

```ts
sport: '🎾 Tennis';
```

---

# Experience

Keep playing and coaching experience separate where both exist.

For coach forms:

```text
Playing experience
Coaching experience
```

Do not use a single ambiguous:

```text
Experience
```

if the backend stores both concepts.

---

# Skill Level

Learner levels may include:

```text
beginner
intermediate
advanced
```

Validate against the supported backend values.

Do not allow arbitrary text when the field is an enum.

---

# Goals

Goals may support multiple selections.

Example:

```ts
goals: string[];
```

When:

```text
Something else
```

is selected, require the custom text if the product expects it.

Do not submit an empty custom goal.

---

# Location Forms

Support:

```text
current location
manual city/neighborhood search
preferred radius
```

Do not require location permission if the user chooses manual entry.

Location permission denial must not trap the user in onboarding.

---

# Coach Application

Coach application validation should include relevant fields such as:

```text
sport
experience
certification
pricing
location
availability
profile
```

Video remains optional.

---

# Certification Validation

Potential fields:

```text
certification name
issuing organization
certificate number
issue date
expiration date
file
```

Validate:

```text
required fields exist
issue date is plausible
expiration date > issue date when expiration exists
file type is supported
file size is supported
```

Backend must also validate.

Do not consider a successfully uploaded document equivalent to verified
certification.

---

# Certification File Upload

Accept only product-approved formats.

Examples may include:

```text
PDF
JPEG
PNG
```

Do not invent file type limits if backend/product requirements already define
them.

Before upload:

- validate file type
- validate file size
- show filename
- show upload progress when useful

After upload:

- show success
- allow replace/remove where permitted
- preserve form state if upload fails

---

# Video Upload

Video is optional.

Validate:

```text
supported format
size limit
duration limit if backend defines one
```

Do not block application submission if video is absent.

---

# Coach Profile Form

Potential fields:

```text
profile image
headline
bio
languages
sports
skill levels
specialties
awards
competition history
```

Use reasonable maximum lengths matching backend constraints.

Do not invent arbitrary frontend-only limits if server constraints exist.

---

# Bio

Allow multiline text.

Protect UI from excessively long content.

Validation may include:

```text
minimum useful length
maximum backend-supported length
```

Avoid forcing overly long biographies.

---

# Pricing

Treat price as a money value.

Do not use floating-point arithmetic for authoritative financial calculations.

User-facing input:

```text
45
```

may be converted according to backend contract.

Possible internal representation:

```text
4500 cents
```

if backend uses minor currency units.

Do not hardcode CAD formatting deep inside generic form primitives.

Whale may initially use CAD, but currency should remain explicit.

---

# Hourly Rate

Validate:

```text
numeric
positive
within backend allowed range
```

Minimum session duration:

```text
60 minutes
```

Do not confuse:

```text
hourly rate
```

with:

```text
booking total
```

---

# Packages

For optional 5- or 10-session packages validate:

```text
positive price
correct session count
coach actually enabled package
```

Do not require package price to be discounted unless product policy says so.

---

# Availability Form

Availability intervals must be valid.

For each interval:

```text
start < end
```

Prevent overlapping intervals for the same day where possible.

Bad:

```text
09:00–12:00
11:00–14:00
```

Good:

```text
09:00–12:00
14:00–18:00
```

Backend must still enforce validity.

---

# Date and Time

Use timezone-safe date/time handling.

Do not validate future/past times based on manually concatenated strings.

Use the project's established date library if one exists.

Be explicit about:

```text
local date
timezone
UTC API representation
```

---

# Booking Form

Validate before submission:

```text
coach selected
sport selected
duration >= 60 minutes
date selected
time selected
location selected when required
package valid when used
facility-fee acknowledgement when required
```

Do not assume availability remains valid until backend confirms booking.

---

# Payment Forms

Use payment-provider UI components.

Do not manually collect or store raw card details unless the payment provider
explicitly requires and secures that integration.

Never place card data into:

```text
Zustand
AsyncStorage
logs
analytics
React Query cache
```

---

# Review Form

Typical fields:

```text
rating
tags
public feedback
optional private feedback
```

Require a rating if product rules require it.

Do not require written feedback unless product explicitly requires it.

Prevent multiple rapid submissions.

Backend must enforce review eligibility.

---

# Profile Editing

Do not send unchanged giant profile payloads unless API contract requires it.

Prefer targeted update DTOs when supported.

Example:

```ts
type UpdateProfileRequest = {
  firstName?: string;
  lastName?: string;
  languages?: string[];
};
```

---

# Unsaved Changes

For meaningful multi-field forms, consider warning before destructive
navigation away if unsaved changes would be lost.

Do not show this warning for every trivial one-field setting.

---

# Keyboard Behavior

Use appropriate keyboard configuration.

Email:

```tsx
keyboardType = 'email-address';
autoCapitalize = 'none';
```

Phone:

```tsx
keyboardType = 'phone-pad';
```

Numeric prices:

```tsx
keyboardType = 'decimal-pad';
```

where appropriate.

Ensure the keyboard does not hide the active input or primary CTA.

---

# Mobile Form Layout

Use:

```text
one-column mobile layouts
clear sections
comfortable spacing
sticky CTA only where it improves completion
```

Avoid desktop-style multi-column forms on phones.

---

# Accessibility

Forms must support:

- screen-reader labels
- error announcements where practical
- large text
- sufficient target size
- focus order
- clear selected states

Do not indicate errors using red border alone.

Use text/icon support.

---

# Sanitization

Do not confuse validation with sanitization.

Avoid destructive transformations to user-entered content.

Reasonable normalization:

```text
trim accidental whitespace
normalize email according to backend expectations
normalize numeric input
```

Do not silently rewrite biography or review content.

---

# Security

Never trust hidden/disabled fields as protection.

A malicious client can send arbitrary values.

Backend must authorize and validate:

```text
coach status
review eligibility
booking ownership
price
package ownership
certification ownership
user identity
```

---

# Form Completion Checklist

Before marking a form complete, verify:

- fields are typed
- labels exist
- required vs optional is accurate
- keyboard configuration is correct
- validation matches backend constraints
- server errors are handled
- field errors appear near fields
- submit loading exists
- unsafe duplicate submission is prevented
- values survive non-destructive errors
- sensitive data is not logged
- accessibility is considered
- long text works
- small screens work
- backend remains authoritative

```

```
