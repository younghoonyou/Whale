"""Apply committed migrations and verify ORM/database schema parity."""

import logging
import os
import time
from pathlib import Path

from alembic.config import Config
from sqlalchemy.exc import OperationalError

from alembic import command

logger = logging.getLogger("whale.schema_sync")
BACKEND_ROOT = Path(__file__).resolve().parents[1]


def build_alembic_config() -> Config:
    config = Config(str(BACKEND_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))
    return config


def synchronize_schema(
    *,
    max_attempts: int,
    retry_delay_seconds: float,
) -> None:
    config = build_alembic_config()

    for attempt in range(1, max_attempts + 1):
        try:
            command.upgrade(config, "head")
            break
        except (OperationalError, OSError):
            if attempt == max_attempts:
                logger.exception(
                    "Database unavailable after %s attempts",
                    max_attempts,
                )
                raise
            logger.warning(
                "Database unavailable; retrying schema migration (%s/%s)",
                attempt,
                max_attempts,
            )
            time.sleep(retry_delay_seconds)

    # This detects model changes that do not have a committed Alembic migration,
    # including missing tables, added/removed columns, indexes, and constraints.
    command.check(config)
    logger.info("Database schema matches committed migrations and ORM metadata")


def main() -> None:
    logging.basicConfig(
        level=os.getenv("LOG_LEVEL", "INFO").upper(),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    synchronize_schema(
        max_attempts=max(1, int(os.getenv("SCHEMA_SYNC_MAX_ATTEMPTS", "30"))),
        retry_delay_seconds=max(
            0,
            float(os.getenv("SCHEMA_SYNC_RETRY_DELAY_SECONDS", "2")),
        ),
    )


if __name__ == "__main__":
    main()
