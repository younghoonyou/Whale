from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import anyio
import stripe

from app.core.config import Settings


@dataclass(frozen=True, slots=True)
class StripeObject:
    id: str
    status: str
    amount: int | None = None
    currency: str | None = None
    latest_charge: str | None = None
    client_secret: str | None = None
    metadata: dict[str, str] | None = None
    raw: dict[str, Any] | None = None


class StripeGateway:
    """Thin async boundary around Stripe's synchronous Python SDK."""

    def __init__(self, settings: Settings) -> None:
        if settings.stripe_secret_key is None:
            raise RuntimeError("Stripe is not configured")
        self._client = stripe.StripeClient(
            settings.stripe_secret_key.get_secret_value(),
            max_network_retries=2,
        )
        self._api_version = settings.stripe_api_version
        self._webhook_secret = (
            settings.stripe_webhook_secret.get_secret_value()
            if settings.stripe_webhook_secret
            else None
        )

    @staticmethod
    def _as_dict(obj: stripe.StripeObject) -> dict[str, Any]:
        return obj.to_dict_recursive()

    @classmethod
    def _object(cls, obj: stripe.StripeObject) -> StripeObject:
        raw = cls._as_dict(obj)
        latest_charge = raw.get("latest_charge")
        if isinstance(latest_charge, dict):
            latest_charge = latest_charge.get("id")
        return StripeObject(
            id=str(raw["id"]),
            status=str(raw.get("status", "")),
            amount=raw.get("amount"),
            currency=raw.get("currency"),
            latest_charge=latest_charge,
            client_secret=raw.get("client_secret"),
            metadata=dict(raw.get("metadata") or {}),
            raw=raw,
        )

    async def create_customer(
        self,
        *,
        user_id: str,
        email: str,
        name: str,
        idempotency_key: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.customers.create(
                {
                    "email": email,
                    "name": name,
                    "metadata": {"user_id": user_id},
                },
                {
                    "idempotency_key": idempotency_key,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def create_recipient_account(
        self,
        *,
        user_id: str,
        email: str,
        display_name: str,
        country: str,
        idempotency_key: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v2.core.accounts.create(
                {
                    "contact_email": email,
                    "display_name": display_name,
                    "dashboard": "express",
                    "defaults": {
                        "currency": "cad",
                        "responsibilities": {
                            "fees_collector": "application",
                            "losses_collector": "application",
                        },
                        "locales": ["en-CA"],
                    },
                    "configuration": {
                        "recipient": {
                            "capabilities": {
                                "stripe_balance": {
                                    "stripe_transfers": {"requested": True}
                                }
                            }
                        }
                    },
                    "identity": {
                        "country": country,
                    },
                    "metadata": {"user_id": user_id},
                    "include": [
                        "configuration.recipient",
                        "requirements",
                        "future_requirements",
                    ],
                },
                {
                    "idempotency_key": idempotency_key,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_account(self, account_id: str) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v2.core.accounts.retrieve(
                account_id,
                {
                    "include": [
                        "configuration.recipient",
                        "requirements",
                        "future_requirements",
                    ]
                },
                {"stripe_version": self._api_version},
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def create_account_link(
        self,
        *,
        account_id: str,
        refresh_url: str,
        return_url: str,
    ) -> str:
        def call() -> stripe.StripeObject:
            return self._client.v1.account_links.create(
                {
                    "account": account_id,
                    "collect": "eventually_due",
                    "refresh_url": refresh_url,
                    "return_url": return_url,
                    "type": "account_onboarding",
                },
                {"stripe_version": self._api_version},
            )

        result = self._as_dict(await anyio.to_thread.run_sync(call))
        return str(result["url"])

    async def create_payment_intent(
        self,
        *,
        booking_id: str,
        lesson_id: str,
        customer_id: str,
        amount: int,
        currency: str,
        idempotency_key: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.payment_intents.create(
                {
                    "amount": amount,
                    "currency": currency,
                    "customer": customer_id,
                    "automatic_payment_methods": {"enabled": True},
                    "metadata": {
                        "booking_id": booking_id,
                        "lesson_id": lesson_id,
                    },
                    "transfer_group": f"booking_{booking_id}",
                },
                {
                    "idempotency_key": idempotency_key,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_payment_intent(self, payment_intent_id: str) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.payment_intents.retrieve(
                payment_intent_id,
                {"expand": ["latest_charge"]},
                {"stripe_version": self._api_version},
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def create_refund(
        self,
        *,
        payment_intent_id: str,
        amount: int,
        reason: str,
        booking_id: str,
        idempotency_key: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.refunds.create(
                {
                    "payment_intent": payment_intent_id,
                    "amount": amount,
                    "metadata": {
                        "booking_id": booking_id,
                        "reason": reason,
                    },
                },
                {
                    "idempotency_key": idempotency_key,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_refund(self, refund_id: str) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.refunds.retrieve(
                refund_id,
                {},
                {"stripe_version": self._api_version},
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_charge(self, charge_id: str) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.charges.retrieve(
                charge_id,
                {"expand": ["balance_transaction"]},
                {"stripe_version": self._api_version},
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_dispute(self, dispute_id: str) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.disputes.retrieve(
                dispute_id,
                {},
                {"stripe_version": self._api_version},
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def create_transfer(
        self,
        *,
        booking_id: str,
        destination_account_id: str,
        source_charge_id: str,
        amount: int,
        currency: str,
        idempotency_key: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.transfers.create(
                {
                    "amount": amount,
                    "currency": currency,
                    "destination": destination_account_id,
                    "source_transaction": source_charge_id,
                    "transfer_group": f"booking_{booking_id}",
                    "metadata": {"booking_id": booking_id},
                },
                {
                    "idempotency_key": idempotency_key,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_transfer(self, transfer_id: str) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.transfers.retrieve(
                transfer_id,
                {},
                {"stripe_version": self._api_version},
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def reverse_transfer(
        self,
        *,
        transfer_id: str,
        amount: int,
        booking_id: str,
        idempotency_key: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.transfers.create_reversal(
                transfer_id,
                {
                    "amount": amount,
                    "metadata": {"booking_id": booking_id},
                },
                {
                    "idempotency_key": idempotency_key,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    async def retrieve_payout(
        self,
        payout_id: str,
        *,
        connected_account_id: str,
    ) -> StripeObject:
        def call() -> stripe.StripeObject:
            return self._client.v1.payouts.retrieve(
                payout_id,
                {},
                {
                    "stripe_account": connected_account_id,
                    "stripe_version": self._api_version,
                },
            )

        return self._object(await anyio.to_thread.run_sync(call))

    def verify_webhook(self, payload: bytes, signature: str) -> dict[str, Any]:
        if self._webhook_secret is None:
            raise RuntimeError("Stripe webhook secret is not configured")
        event = stripe.Webhook.construct_event(
            payload,
            signature,
            self._webhook_secret,
        )
        return event.to_dict_recursive()
