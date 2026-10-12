"""Import all ORM models so Alembic can discover their metadata."""

from app.domains.coaches.models import (
    Certification,
    CoachProfile,
    CoachSport,
    WeeklySlot,
)
from app.domains.lessons.models import Lesson, LessonParticipant
from app.domains.payments.models import (
    Attendance,
    AuditLog,
    Booking,
    CoachPayout,
    CoachTransfer,
    DisputeResolution,
    NotificationOutbox,
    Payment,
    PaymentLedger,
    Refund,
    SettlementOperation,
    StripeWebhookEvent,
)
from app.domains.ratings.models import Rating
from app.domains.users.models import User

__all__ = [
    "Attendance",
    "AuditLog",
    "Booking",
    "Certification",
    "CoachPayout",
    "CoachProfile",
    "CoachSport",
    "CoachTransfer",
    "DisputeResolution",
    "Lesson",
    "LessonParticipant",
    "NotificationOutbox",
    "Payment",
    "PaymentLedger",
    "Rating",
    "Refund",
    "SettlementOperation",
    "StripeWebhookEvent",
    "User",
    "WeeklySlot",
]
