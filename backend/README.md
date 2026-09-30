# Whale API

Production-oriented FastAPI foundation for Whale's sports coaching marketplace.
PostgreSQL is the durable source of truth. Redis is reserved for authenticated
sessions and other ephemeral operational state.

## Architecture

Domain code follows:

```text
Router -> Service -> Repository -> PostgreSQL
Service -> Provider Adapter
```

Routers handle HTTP concerns, services own transactions and business rules, and
repositories contain persistence queries. Pydantic API schemas remain separate
from SQLAlchemy models.

## Setup

Python 3.12 or newer is required.

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
cp .env.example .env
```

`.env` is local-only configuration and must not contain committed production
credentials.

## PostgreSQL

Create local development and test databases:

```bash
createdb whale
createdb whale_test
```

Configure `DATABASE_URL` with an asyncpg URL:

```text
postgresql+asyncpg://whale:whale@localhost:5432/whale
```

Apply migrations from `backend/`:

```bash
alembic upgrade head
```

The application never uses `create_all()` as a production migration strategy.

When a SQLAlchemy model changes, generate and review a migration:

```bash
alembic revision --autogenerate -m "describe schema change"
alembic upgrade head
```

`python scripts/schema_sync.py` applies committed migrations and then runs
Alembic's schema drift check. It detects tables, columns, indexes, or constraints
that differ from the ORM metadata. It intentionally does not generate or apply
unreviewed destructive schema changes.

## Redis

Run Redis locally and configure:

```text
REDIS_URL=redis://localhost:6379/0
```

The application creates one async Redis client during startup and closes it
during shutdown. Opaque session credentials are stored as SHA-256 digests with
idle and absolute TTLs. Rate-limit counters use the same Redis instance.

See [docs/auth.md](docs/auth.md) for mock accounts, Cognito, role dependencies,
and rate-limit settings.

## Run

From `backend/`:

```bash
uvicorn app.main:app --reload
```

## Docker Compose

From the repository root:

```bash
docker compose up --build
```

This starts:

- FastAPI at `http://localhost:8000`
- PostgreSQL at `localhost:5432`
- Redis at `localhost:6379`

The API container waits for healthy dependencies, applies committed Alembic
migrations, verifies ORM/database schema parity, and then starts Uvicorn.

```bash
docker compose logs -f api
docker compose down
```

The Compose credentials are local development defaults. Supply
`POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` through a secure
deployment environment outside local development.

Production deployments with multiple API replicas should run schema migration
as a single release job before scaling application containers.

Development OpenAPI is available at:

```text
http://localhost:8000/docs
```

Health endpoints:

```text
GET /livez
GET /readyz
```

`/readyz` checks PostgreSQL and Redis with short timeouts.

## Payments

Whale uses Stripe Connect separate charges and transfers. Learners pay the
platform. Coach transfers happen only after attendance verification and the
dispute window. PostgreSQL stores Stripe IDs, integer-cent snapshots, ledger
entries, and settlement operations. It does not store card details.

See [docs/payments.md](docs/payments.md) for environment variables, Dashboard
setup, Stripe CLI usage, commission and cancellation rules, and settlement
recovery.

Run the durable worker separately from the API process:

```bash
python -m app.workers.settlement
```

## Tests and quality

```bash
pytest
ruff check .
ruff format --check .
```

Unit tests replace infrastructure dependencies with controlled fakes. Future
PostgreSQL-specific constraints, locking, and concurrency behavior must run
against the `whale_test` PostgreSQL database, never SQLite. Redis session
integration tests will use a dedicated Redis test database.

## Authentication

Token-based sessions are documented in [docs/auth.md](docs/auth.md).

Development mock login:

```text
POST /api/v1/auth/login
{"email": "learner@whale.dev", "password": "WhaleLearner123!"}
```

## Deferred vertical slices

Authentication, sessions, and paginated lesson lists are implemented. Coach
verification, packages, messaging, notifications, and files remain later
vertical slices. No unauthenticated user-data endpoint is exposed outside the
documented public auth and webhook routes.
