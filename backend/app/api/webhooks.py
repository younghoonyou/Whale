from typing import Annotated

from fastapi import APIRouter, Header, Request

from app.domains.payments.dependencies import PaymentServiceDependency
from app.domains.payments.router import stripe_webhook

router = APIRouter()


@router.post("/webhooks/stripe", tags=["webhooks"])
async def stripe_webhook_root(
    request: Request,
    service: PaymentServiceDependency,
    stripe_signature: Annotated[str | None, Header(alias="Stripe-Signature")] = None,
) -> dict[str, str]:
    return await stripe_webhook(request, service, stripe_signature)
