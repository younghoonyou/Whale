"""Durable settlement and webhook worker.

Run from backend/:

    python -m app.workers.settlement
"""

from __future__ import annotations

import asyncio
import logging

from app.core.config import get_settings
from app.db.session import close_database, session_factory
from app.domains.payments.service import PaymentService
from app.domains.payments.stripe_gateway import StripeGateway

logger = logging.getLogger("whale.settlement_worker")


async def run_forever() -> None:
    settings = get_settings()
    stripe_gateway = (
        StripeGateway(settings) if settings.stripe_secret_key is not None else None
    )
    logger.info("Settlement worker started")
    while True:
        async with session_factory() as session:
            service = PaymentService(session, settings, stripe_gateway)
            try:
                summary = await service.run_worker_cycle()
                if any(summary.values()):
                    logger.info("Settlement cycle completed", extra=summary)
            except Exception:
                logger.exception("Settlement cycle failed")
                await session.rollback()
        await asyncio.sleep(5)


def main() -> None:
    logging.basicConfig(
        level=get_settings().log_level.upper(),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    try:
        asyncio.run(run_forever())
    finally:
        asyncio.run(close_database())


if __name__ == "__main__":
    main()
