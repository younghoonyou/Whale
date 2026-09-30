"""Add the user's active marketplace role.

Revision ID: 20260919_0003
Revises: 20260919_0002
Create Date: 2026-09-19 14:30:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "20260919_0003"
down_revision: str | None = "20260919_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

user_role = postgresql.ENUM(
    "learner",
    "coach",
    name="user_role",
    create_type=False,
)


def upgrade() -> None:
    bind = op.get_bind()
    user_role.create(bind, checkfirst=True)
    op.add_column(
        "users",
        sa.Column(
            "role",
            user_role,
            server_default=sa.text("'learner'"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "role")
    bind = op.get_bind()
    user_role.drop(bind, checkfirst=True)
