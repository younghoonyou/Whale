# Authentication and authorization

Whale issues an **opaque session token** after identity is verified. The mobile
app sends it as `Authorization: Bearer <token>`. Redis stores a SHA-256 digest
of the token, never the raw credential.

This is token-based authentication. It is not a JWT. Cognito (or the
development mock) proves identity. Whale then creates its own session.

```text
React Native
  → email/password or Google/Apple identity token
  → FastAPI /api/v1/auth/login or /auth/social
  → identity provider (mock or Cognito)
  → PostgreSQL user get-or-create
  → Redis session:{sha256(token)}
  → opaque session token returned to the client
```

## Development mock

`AUTH_PROVIDER=mock` (default outside production).

| Account | Email | Password | Role |
|---------|-------|----------|------|
| Learner | `learner@whale.dev` | `WhaleLearner123!` | learner |
| Coach | `coach@whale.dev` | `WhaleCoach123!` | coach |

Social login in mock mode accepts identity tokens:

```text
mock:google:learner@whale.dev
mock:apple:coach@whale.dev
```

Production refuses to start with `AUTH_PROVIDER=mock`.

## Cognito

Set `AUTH_PROVIDER=cognito` plus:

```text
COGNITO_REGION=
COGNITO_USER_POOL_ID=
COGNITO_APP_CLIENT_ID=
COGNITO_APP_CLIENT_SECRET=   # if the app client is confidential
```

Password login uses Cognito `InitiateAuth` (`USER_PASSWORD_AUTH`). Google and
Apple sign-in send the Cognito ID token to `POST /api/v1/auth/social`. The API
verifies RS256 JWTs against the user-pool JWKS (`PyJWT` and `cryptography`).

Configure the user pool with Google and Sign in with Apple as federated IdPs
and enable `USER_PASSWORD_AUTH` for the app client used by mobile.

## HTTP API

| Method | Path | Auth | Notes |
|--------|------|------|------|
| POST | `/api/v1/auth/login` | Public | Email + password |
| POST | `/api/v1/auth/social` | Public | `provider`: `google` or `apple` |
| POST | `/api/v1/auth/logout` | Session | Revokes the Redis session |
| GET | `/api/v1/auth/me` | Learner or coach | Current user |

Session TTLs:

```text
SESSION_IDLE_TTL_SECONDS=1800
SESSION_ABSOLUTE_TTL_SECONDS=604800
```

Idle TTL is refreshed on each authenticated request. Absolute TTL is not.

Logout deletes both Redis keys. Removing the token from the device is not
enough.

## Role decorator

Use `LearnerUser` and `CoachUser` from `app.core.roles`.

Coaches inherit learner access. A coach can call any endpoint annotated with
`LearnerUser`. Learner accounts cannot call `CoachUser` endpoints.

```python
from app.core.roles import CoachUser, LearnerUser

@router.get("/lessons")
async def list_lessons(user: LearnerUser) -> LessonListResponse:
    ...

@router.post("/lessons")
async def create_lesson(user: CoachUser, payload: LessonCreate) -> LessonRead:
    ...
```

`require_roles(UserRole.LEARNER, UserRole.COACH)` and `role_required(...)` are
the same factory. Authorization always reloads the user from PostgreSQL. Session
payloads are not trusted for role or coach verification.

## Middleware

Starlette middleware (outer to inner):

1. `RequestContextMiddleware` — request ID and access logs
2. `AuthenticationMiddleware` — Bearer lookup, bind `request.state.session_user_id`
3. `RateLimitMiddleware` — Redis INCR + EXPIRE (TTL = window)
4. `AuthorizationMiddleware` — 401 for non-public `/api/v1` routes

Public API routes:

- `GET /api/v1`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/social`
- Stripe webhooks

If Redis cannot load a session or increment a rate-limit key, protected
requests fail closed (`503`).

## Rate limits

| Bucket | Default | Key |
|--------|---------|-----|
| API | 120 / 60s | authenticated user id, else client IP |
| Auth POST | 10 / 60s | client IP |

Responses include `X-RateLimit-Limit` and `X-RateLimit-Remaining`. Exceeded
requests return `429` `RATE_LIMIT_EXCEEDED` with `Retry-After`.

```text
RATE_LIMIT_REQUESTS=120
RATE_LIMIT_WINDOW_SECONDS=60
AUTH_RATE_LIMIT_REQUESTS=10
AUTH_RATE_LIMIT_WINDOW_SECONDS=60
```

## Logging

`app/core/logger_config.py` configures JSON logs on stderr. Fields include
`timestamp`, `level`, `service`, `environment`, `request_id`, `user_id`,
`client_ip`, `method`, `endpoint`, and `message`.

Never log passwords, session tokens, or `Authorization` headers.

## Lesson list pagination

```text
GET /api/v1/lessons?scope=booked|created&timeframe=upcoming|history|all&limit=20&cursor=
```

`scope=created` requires a coach. `scope=booked` is available to learners and
coaches (a coach booking as a learner).

Response:

```json
{
  "items": [],
  "next_cursor": "opaque",
  "has_more": true,
  "limit": 20
}
```

The mobile Training **My Lessons** tab uses infinite scrolling against this
API.
