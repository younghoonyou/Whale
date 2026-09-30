from app.core.config import Settings
from app.core.logger_config import configure_logging, extra_fields, get_logger


def test_configure_logging_sets_service_logger(capfd) -> None:
    configure_logging(
        Settings(
            app_env="test",
            auth_provider="mock",
            database_url=("postgresql+asyncpg://whale:whale@localhost:5432/whale_test"),
        )
    )
    logger = get_logger("whale.test")
    logger.info("logger-config-ready")
    captured = capfd.readouterr()
    assert "logger-config-ready" in captured.err + captured.out


def test_extra_fields_drop_empty_values() -> None:
    assert extra_fields(user_id="abc", token=None) == {"user_id": "abc"}
