from app.core.roles import resolve_allowed_roles
from app.domains.users.models import UserRole


def test_coaches_inherit_learner_permissions() -> None:
    assert resolve_allowed_roles(UserRole.LEARNER) == {
        UserRole.LEARNER,
        UserRole.COACH,
    }


def test_coach_endpoints_do_not_include_learners() -> None:
    assert resolve_allowed_roles(UserRole.COACH) == {UserRole.COACH}
