from dataclasses import dataclass
from enum import StrEnum
from typing import Literal, Protocol
from uuid import UUID


class PaymentMethod(StrEnum):
    UPI = "upi"
    CARD = "card"


Outcome = Literal["succeeded", "failed"]


@dataclass(frozen=True)
class ProviderEvent:
    """A provider saying how a payment went."""

    id: str
    provider: str
    ref: str
    outcome: Outcome


class PaymentProvider(Protocol):
    """What a payment company has to be able to do. Another one can be added beside the test one."""

    name: str

    async def charge(self, payment_id: UUID, amount: int, outcome: Outcome) -> ProviderEvent: ...

    async def refund(self, ref: str, amount: int) -> None: ...


class TestProvider:
    """Moves no money. The caller picks the outcome, so failures can be tried too."""

    name = "test"

    async def charge(self, payment_id: UUID, amount: int, outcome: Outcome) -> ProviderEvent:
        return ProviderEvent(
            id=f"event_{payment_id}", provider=self.name, ref=f"test_{payment_id}", outcome=outcome
        )

    async def refund(self, ref: str, amount: int) -> None:
        return None


provider: PaymentProvider = TestProvider()
