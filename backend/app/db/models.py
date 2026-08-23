"""Import all ORM models so Alembic can discover their metadata."""

from app.domains.users.models import User

__all__ = ["User"]
