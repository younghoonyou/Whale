from typing import Annotated

from fastapi import Depends, Request, status

from app.core.dependencies import AppSettings, DatabaseSession
from app.core.exceptions import AppError
from app.domains.payments.service import PaymentService
from app.domains.payments.stripe_gateway import StripeGateway


def get_stripe_gateway(request: Request) -> StripeGateway:
    gateway = getattr(request.app.state, "stripe_gateway", None)
    if gateway is None:
        raise AppError(
            code="PAYMENTS_UNAVAILABLE",
            message="Payments are temporarily unavailable.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    return gateway


def get_optional_stripe_gateway(request: Request) -> StripeGateway | None:
    return getattr(request.app.state, "stripe_gateway", None)


def get_payment_service(
    session: DatabaseSession,
    settings: AppSettings,
    stripe_gateway: Annotated[
        StripeGateway | None,
        Depends(get_optional_stripe_gateway),
    ],
) -> PaymentService:
    return PaymentService(session, settings, stripe_gateway)


StripeDependency = Annotated[StripeGateway, Depends(get_stripe_gateway)]
PaymentServiceDependency = Annotated[PaymentService, Depends(get_payment_service)]
