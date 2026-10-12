"""Data-access layer for coach profiles."""

from __future__ import annotations

import base64
import math
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.domains.coaches.models import CoachProfile, CoachSport, Sport, WeeklySlot
from app.domains.coaches.schemas import CoachFilters
from app.domains.users.models import CoachStatus


class CoachRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # ------------------------------------------------------------------
    # Read helpers
    # ------------------------------------------------------------------

    async def get_by_id(self, profile_id: UUID) -> CoachProfile | None:
        stmt = (
            select(CoachProfile)
            .where(CoachProfile.id == profile_id)
            .options(
                selectinload(CoachProfile.sports),
                selectinload(CoachProfile.certifications),
                selectinload(CoachProfile.weekly_slots),
            )
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_user_id(self, coach_user_id: UUID) -> CoachProfile | None:
        stmt = (
            select(CoachProfile)
            .where(CoachProfile.coach_user_id == coach_user_id)
            .options(
                selectinload(CoachProfile.sports),
                selectinload(CoachProfile.certifications),
                selectinload(CoachProfile.weekly_slots),
            )
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def list_coaches(
        self,
        filters: CoachFilters,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[CoachProfile], str | None]:
        """Return (items, next_cursor)."""
        from app.domains.users.models import User  # avoid circular

        stmt = (
            select(CoachProfile)
            .join(User, User.id == CoachProfile.coach_user_id)
            .where(User.coach_status == CoachStatus.VERIFIED)
            .options(
                selectinload(CoachProfile.sports),
                selectinload(CoachProfile.certifications),
            )
        )

        if filters.accepting_only:
            stmt = stmt.where(CoachProfile.is_accepting_bookings.is_(True))

        if filters.min_rating is not None:
            stmt = stmt.where(CoachProfile.avg_rating >= filters.min_rating)

        if filters.max_rate_minor is not None:
            stmt = stmt.where(CoachProfile.hourly_rate_minor <= filters.max_rate_minor)

        if filters.sport is not None:
            stmt = stmt.join(
                CoachSport, CoachSport.profile_id == CoachProfile.id
            ).where(CoachSport.sport == filters.sport)

        if filters.search:
            like = f"%{filters.search.lower()}%"
            stmt = stmt.where(CoachProfile.bio.ilike(like))

        # Cursor-based pagination: cursor encodes last seen avg_rating+id
        if cursor:
            try:
                raw = base64.b64decode(cursor.encode()).decode()
                last_rating, last_id = raw.split("|")
                stmt = stmt.where(
                    (CoachProfile.avg_rating < float(last_rating))
                    | (
                        (CoachProfile.avg_rating == float(last_rating))
                        & (CoachProfile.id > UUID(last_id))
                    )
                )
            except Exception:
                pass  # ignore malformed cursors

        stmt = stmt.order_by(
            CoachProfile.avg_rating.desc(), CoachProfile.id.asc()
        ).limit(limit + 1)

        result = await self._session.execute(stmt)
        rows = list(result.scalars().all())

        next_cursor: str | None = None
        if len(rows) > limit:
            rows = rows[:limit]
            last = rows[-1]
            raw = f"{last.avg_rating}|{last.id}"
            next_cursor = base64.b64encode(raw.encode()).decode()

        return rows, next_cursor

    # ------------------------------------------------------------------
    # Write helpers
    # ------------------------------------------------------------------

    def add(self, profile: CoachProfile) -> None:
        self._session.add(profile)

    async def flush(self) -> None:
        await self._session.flush()


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return approximate distance in km between two (lat, lon) points."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
