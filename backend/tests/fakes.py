from __future__ import annotations

import time
from typing import Any

from stripe import SignatureVerificationError

from app.domains.payments.stripe_gateway import StripeObject


class InMemoryRedis:
    def __init__(self) -> None:
        self._values: dict[str, str] = {}
        self._expires: dict[str, float] = {}

    def _purge(self, key: str) -> None:
        expires_at = self._expires.get(key)
        if expires_at is not None and expires_at <= time.monotonic():
            self._values.pop(key, None)
            self._expires.pop(key, None)

    async def get(self, key: str) -> str | None:
        self._purge(key)
        return self._values.get(key)

    async def mget(self, *keys: str) -> list[str | None]:
        return [await self.get(key) for key in keys]

    async def set(self, key: str, value: str, ex: int | None = None) -> bool:
        self._values[key] = value
        if ex is None:
            self._expires.pop(key, None)
        else:
            self._expires[key] = time.monotonic() + ex
        return True

    async def delete(self, *keys: str) -> int:
        removed = 0
        for key in keys:
            if key in self._values or key in self._expires:
                removed += 1
            self._values.pop(key, None)
            self._expires.pop(key, None)
        return removed

    async def incr(self, key: str) -> int:
        current = int((await self.get(key)) or 0) + 1
        ttl = await self.ttl(key)
        await self.set(key, str(current), ex=ttl if ttl > 0 else None)
        return current

    async def expire(self, key: str, seconds: int) -> bool:
        if await self.get(key) is None:
            return False
        self._expires[key] = time.monotonic() + seconds
        return True

    async def ttl(self, key: str) -> int:
        self._purge(key)
        if key not in self._values:
            return -2
        expires_at = self._expires.get(key)
        if expires_at is None:
            return -1
        return max(int(expires_at - time.monotonic()), 0)

    async def ping(self) -> bool:
        return True

    async def aclose(self) -> None:
        return None


class FakeStripeGateway:
    def __init__(self) -> None:
        self.customers: dict[str, StripeObject] = {}
        self.accounts: dict[str, StripeObject] = {}
        self.intents: dict[str, StripeObject] = {}
        self.refunds: dict[str, StripeObject] = {}
        self.transfers: dict[str, StripeObject] = {}
        self.payouts: dict[str, StripeObject] = {}
        self.charges: dict[str, StripeObject] = {}
        self.timeout_next = False
        self.fail_next: str | None = None
        self.created_intents = 0
        self.created_refunds = 0
        self.created_transfers = 0

    def _maybe_fail(self) -> None:
        if self.timeout_next:
            self.timeout_next = False
            raise TimeoutError("Stripe timeout")
        if self.fail_next:
            message = self.fail_next
            self.fail_next = None
            raise RuntimeError(message)

    async def create_customer(self, **kwargs: Any) -> StripeObject:
        customer = StripeObject(
            id=f"cus_{kwargs['user_id'][:8]}",
            status="active",
            metadata={"user_id": kwargs["user_id"]},
        )
        self.customers[customer.id] = customer
        return customer

    async def create_recipient_account(self, **kwargs: Any) -> StripeObject:
        account = StripeObject(
            id=f"acct_{kwargs['user_id'][:8]}",
            status="restricted",
            raw={
                "configuration": {
                    "recipient": {
                        "capabilities": {
                            "stripe_balance": {"stripe_transfers": {"status": "active"}}
                        }
                    }
                },
                "requirements": {"currently_due": []},
            },
        )
        self.accounts[account.id] = account
        return account

    async def retrieve_account(self, account_id: str) -> StripeObject:
        return self.accounts[account_id]

    async def create_account_link(self, **kwargs: Any) -> str:
        return "https://connect.stripe.com/setup/test"

    async def create_payment_intent(self, **kwargs: Any) -> StripeObject:
        self._maybe_fail()
        self.created_intents += 1
        intent_id = f"pi_{kwargs['booking_id'][:8]}"
        charge_id = f"ch_{kwargs['booking_id'][:8]}"
        intent = StripeObject(
            id=intent_id,
            status="requires_payment_method",
            amount=kwargs["amount"],
            currency=kwargs["currency"],
            latest_charge=None,
            client_secret=f"{intent_id}_secret",
            metadata={"booking_id": kwargs["booking_id"]},
        )
        self.intents[intent_id] = intent
        self.charges[charge_id] = StripeObject(
            id=charge_id,
            status="succeeded",
            amount=kwargs["amount"],
            currency=kwargs["currency"],
            raw={"balance_transaction": {"fee": 320}},
        )
        return intent

    async def retrieve_payment_intent(self, payment_intent_id: str) -> StripeObject:
        return self.intents[payment_intent_id]

    def succeed_intent(self, payment_intent_id: str) -> None:
        current = self.intents[payment_intent_id]
        charge_id = f"ch_{payment_intent_id[3:]}"
        self.intents[payment_intent_id] = StripeObject(
            id=current.id,
            status="succeeded",
            amount=current.amount,
            currency=current.currency,
            latest_charge=charge_id,
            client_secret=current.client_secret,
            metadata=current.metadata,
        )

    def fail_intent(self, payment_intent_id: str) -> None:
        current = self.intents[payment_intent_id]
        self.intents[payment_intent_id] = StripeObject(
            id=current.id,
            status="requires_payment_method",
            amount=current.amount,
            currency=current.currency,
            client_secret=current.client_secret,
            metadata=current.metadata,
        )

    async def create_refund(self, **kwargs: Any) -> StripeObject:
        self._maybe_fail()
        self.created_refunds += 1
        refund = StripeObject(
            id=f"re_{kwargs['booking_id'][:8]}{self.created_refunds}",
            status="succeeded",
            amount=kwargs["amount"],
        )
        self.refunds[refund.id] = refund
        return refund

    async def retrieve_refund(self, refund_id: str) -> StripeObject:
        return self.refunds[refund_id]

    async def retrieve_charge(self, charge_id: str) -> StripeObject:
        return self.charges[charge_id]

    async def retrieve_dispute(self, dispute_id: str) -> StripeObject:
        return StripeObject(
            id=dispute_id, status="needs_response", raw={"charge": None}
        )

    async def create_transfer(self, **kwargs: Any) -> StripeObject:
        self._maybe_fail()
        self.created_transfers += 1
        transfer = StripeObject(
            id=f"tr_{kwargs['booking_id'][:8]}",
            status="pending",
            amount=kwargs["amount"],
            currency=kwargs["currency"],
        )
        self.transfers[transfer.id] = transfer
        return transfer

    async def retrieve_transfer(self, transfer_id: str) -> StripeObject:
        return self.transfers[transfer_id]

    async def reverse_transfer(self, **kwargs: Any) -> StripeObject:
        self._maybe_fail()
        return StripeObject(id=f"trr_{kwargs['transfer_id']}", status="succeeded")

    async def retrieve_payout(self, payout_id: str, **kwargs: Any) -> StripeObject:
        return self.payouts[payout_id]

    def verify_webhook(self, payload: bytes, signature: str) -> dict[str, Any]:
        if signature != "t=1,v1=valid":
            raise SignatureVerificationError("Invalid signature", payload, signature)
        import json

        return json.loads(payload.decode())
