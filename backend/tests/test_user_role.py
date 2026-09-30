from app.domains.users.models import User, UserRole
from app.domains.users.schemas import UserCreateData


def test_user_role_is_persisted_as_supported_values() -> None:
    role_column = User.__table__.c.role

    assert role_column.nullable is False
    assert role_column.type.enums == [role.value for role in UserRole]
    assert role_column.server_default.arg == UserRole.LEARNER.value


def test_user_creation_defaults_to_learner_role() -> None:
    data = UserCreateData(
        email="learner@example.com",
        first_name="New",
        last_name="Learner",
    )

    assert data.role is UserRole.LEARNER
