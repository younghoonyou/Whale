# Whale payment service

Whale uses Stripe Connect **separate charges and transfers**. Learners pay the
platform. Coaches receive transfers only after settlement eligibility is
verified. Bank payouts are Stripe-owned and tracked separately from transfers.

PostgreSQL stores confirmation status, Stripe object IDs, integer-cent
snapshots, an append-only ledger, webhook receipts, and settlement operations.
Card numbers, payment-method secrets, and raw processor payloads are never
stored. Charge and payout details can be fetched from Stripe with the stored
IDs.

Currency is CAD. All authoritative amounts are integer cents.

## Environment variables

```text
STRIPE_SECRET_KEY=rk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_API_VERSION=2026-07-29.dahlia
STRIPE_CONNECT_COUNTRY=CA
STRIPE_CONNECT_RETURN_URL=whale://payments/connect/return
STRIPE_CONNECT_REFRESH_URL=whale://payments/connect/refresh
DEFAULT_CURRENCY=cad
GROUP_FINALIZATION_HOURS_BEFORE_START=6
CANCELLATION_LOCK_HOURS_AFTER_CONFIRMATION=6
ATTENDANCE_DISPUTE_WINDOW_HOURS=24
PAYMENT_RESERVATION_MINUTES=30
WORKER_BATCH_SIZE=50
```

Production refuses to start without `STRIPE_SECRET_KEY` and
`STRIPE_WEBHOOK_SECRET`.

## Stripe Dashboard setup

1. Create a Canadian platform account and enable Connect.
2. Use a recipient/connected-account configuration that can receive
   `stripe_transfers` from the platform balance.
3. Configure the platform as the fees and losses collector so Stripe processing
   fees are paid by Whale, not deducted from the coach's agreed earnings.
4. Add webhook endpoints:
   - `https://<api-host>/webhooks/stripe`
   - local: `stripe listen --forward-to localhost:8000/webhooks/stripe`
5. Subscribe to:

```text
payment_intent.succeeded
payment_intent.payment_failed
payment_intent.processing
charge.refunded
charge.dispute.created
charge.dispute.closed
refund.created
refund.updated
refund.failed
transfer.created
transfer.reversed
account.updated
payout.paid
payout.failed
```

6. Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET`.
7. Keep platform payouts conservative. The ledger records coach liabilities and
   refund liabilities so the platform does not spend funds still owed.

## Stripe CLI

```bash
stripe login
stripe listen --forward-to localhost:8000/webhooks/stripe
stripe trigger payment_intent.succeeded
```

The first `stripe listen` output contains `whsec_...`.

## Worker

Do not rely on FastAPI `BackgroundTasks` for money movement.

```bash
cd backend
python -m app.workers.settlement
```

Each cycle:

1. Expires unpaid reservations (unless the payment is still `processing`).
2. Processes persisted Stripe webhook events.
3. Finalizes group lessons at the cutoff.
4. Enqueues eligible completion transfers.
5. Executes refund, transfer, and reversal operations with Stripe idempotency
   keys.

Stripe API calls happen outside database transactions. Timeouts mark the
operation `requires_reconciliation` and retry with the same idempotency key.

## API examples

All application routes are under `/api/v1` except the Stripe webhook, which is
also mounted at `/webhooks/stripe`.

```http
POST /api/v1/payments/connect/accounts
POST /api/v1/payments/connect/onboarding-link
GET  /api/v1/payments/connect/status

POST /api/v1/lessons
GET  /api/v1/lessons/{lesson_id}
PATCH /api/v1/lessons/{lesson_id}
POST /api/v1/lessons/{lesson_id}/cancel
POST /api/v1/lessons/{lesson_id}/bookings
GET  /api/v1/lessons/{lesson_id}/participants

GET  /api/v1/bookings/{booking_id}
POST /api/v1/bookings/{booking_id}/payment-intent
GET  /api/v1/bookings/{booking_id}/payment
POST /api/v1/bookings/{booking_id}/cancel
POST /api/v1/bookings/{booking_id}/attendance/confirm
POST /api/v1/bookings/{booking_id}/attendance/report-no-show

POST /api/v1/admin/bookings/{booking_id}/resolve-dispute
POST /webhooks/stripe
```

Create a group lesson:

```json
{
  "lesson_type": "group",
  "title": "Saturday pickleball",
  "description": "Intermediate drills",
  "location": "Queen's Park courts",
  "price_amount": 10000,
  "currency": "cad",
  "starts_at": "2026-09-26T18:00:00+00:00",
  "ends_at": "2026-09-26T19:00:00+00:00",
  "booking_cutoff_at": "2026-09-26T16:00:00+00:00",
  "max_participants": 4
}
```

PaymentIntent creation returns a Stripe `client_secret` for the mobile SDK.
A frontend success screen does not confirm the booking. Confirmation happens
only after `payment_intent.succeeded` is verified against Stripe and the stored
price snapshot.

## Commission

Policy version: `2026-09-19`.

| Lesson | Platform | Coach |
| --- | --- | --- |
| Private | 15% | 85% |
| Group | 13% | 87% |

Integer rounding:

```text
platform_fee = round_half_up(gross * basis_points / 10000)
coach_earnings = gross - platform_fee
```

The snapshot is stored on the booking and is never recalculated later.

## Cancellation

**Provisional v1 rule:** cancellation is blocked for
`CANCELLATION_LOCK_HOURS_AFTER_CONFIRMATION` hours **after booking
confirmation**, not hours before start. Cancellation is also blocked after the
lesson start. Do not silently reinterpret this rule.

Eligible learner cancellation, private or group:

```text
$100 payment
$80 learner refund
$10 coach compensation
$10 platform commission
```

This distribution replaces the 15%/13% completion commission. The coach does
not also receive completion earnings for that booking.

## Coach no-show

Authorized resolution only:

```text
$100 learner refund
$0 coach
$0 platform
```

A verified incident increments `users.coach_no_show_incidents`. It does not
change star ratings.

## Learner no-show

The outcome is recorded. No automatic financial penalty exists yet. Settlement
stays blocked until a policy is added.

## Private lesson lifecycle

1. Verified coach with a ready Connect account publishes a private lesson.
2. Learner reserves the only seat.
3. Learner creates a PaymentIntent and pays.
4. Webhook confirms Stripe state and marks the booking confirmed.
5. After the lesson, both parties confirm attendance.
6. After the dispute window, the worker transfers 85% to the coach.

## Group lesson lifecycle

1. Group lessons start in `pending_minimum`.
2. Each learner has an independent booking and PaymentIntent.
3. Only paid, confirmed, non-cancelled bookings count.
4. At `GROUP_FINALIZATION_HOURS_BEFORE_START` before start:
   - 2+ confirmed participants: lesson is finalized and scheduled.
   - fewer than 2: lesson is cancelled and remaining paid bookings are refunded
     100%. The coach receives $0 and the platform retains $0.
5. Groups are never auto-converted to private lessons.
6. If a learner cancels after finalization and the group falls below 2, the
   departing learner gets the cancellation split and remaining learners are
   refunded 100%. Cancellation compensation is not paid twice.

## Settlement recovery

| Symptom | Recovery |
| --- | --- |
| Duplicate webhook | Unique `stripe_event_id`; second persist is a no-op |
| Worker crash after Stripe success | Retry with the same idempotency key, then store the Stripe ID |
| Stripe timeout | Operation status `requires_reconciliation` |
| Insufficient platform balance | Retry later; do not invent a transfer |
| Refund after transfer | Reverse the transfer as a separate operation |
| Chargeback | Booking becomes disputed; automatic transfer is blocked |
| Uncertain operation | Retrieve the Stripe object before creating another |

Coaches cannot trigger their own transfers or edit financial allocations.
Admin dispute resolution is the only path through conflicting attendance.
