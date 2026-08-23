from alembic import command
from scripts.schema_sync import synchronize_schema


def test_schema_sync_applies_migrations_before_drift_check(
    monkeypatch,
) -> None:
    calls: list[str] = []
    monkeypatch.setattr(
        command,
        "upgrade",
        lambda _config, revision: calls.append(f"upgrade:{revision}"),
    )
    monkeypatch.setattr(
        command,
        "check",
        lambda _config: calls.append("check"),
    )

    synchronize_schema(max_attempts=1, retry_delay_seconds=0)

    assert calls == ["upgrade:head", "check"]
