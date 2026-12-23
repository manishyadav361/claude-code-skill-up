from datetime import date, datetime
from enum import StrEnum
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints

from app.core.money import Money
from app.modules.listings import HomeSummary, StayRequest
from app.modules.payments import Outcome, PaymentMethod
from app.modules.pricing import PriceLine


class Stage(StrEnum):
    """Where a trip has got to."""

    HELD = "held"
    REQUESTED = "requested"
    UPCOMING = "upcoming"
    STAYING = "staying"
    COMPLETED = "completed"
    DECLINED = "declined"
    EXPIRED = "expired"
    CANCELLED_BY_GUEST = "cancelled_by_guest"
    CANCELLED_BY_HOST = "cancelled_by_host"


class NewBooking(StayRequest):
    home_id: UUID


class PayRequest(BaseModel):
    method: PaymentMethod
    contact_name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
    ]
    contact_phone: Annotated[
        str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[0-9][0-9 ()-]{6,18}[0-9]$")
    ]
    message: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""
    test_outcome: Outcome = Field(
        default="succeeded", description="No money moves, so choose how the payment goes"
    )


class CancelRequest(BaseModel):
    expected_refund_minor: int = Field(
        ge=0, description="The refund the person was shown. Cancelling stops if it has changed."
    )


class ExactPoint(BaseModel):
    lat: float
    lng: float


class Arrival(BaseModel):
    """Private details, given only while a booking is confirmed."""

    address: str
    point: ExactPoint
    entry_notes: str
    wifi_notes: str


class Cancellation(BaseModel):
    refund: Money = Field(description="What cancelling today gives back")
    free_until: date | None
    half_until: date | None


class PaymentSummary(BaseModel):
    method: PaymentMethod
    paid: Money
    refunded: Money | None


class Trip(BaseModel):
    id: UUID
    stage: Stage
    home: HomeSummary
    check_in: date
    check_out: date
    guests: int
    total: Money


class TripDetail(Trip):
    reference: str = Field(examples=["7F3A91C2"])
    nights: int
    lines: list[PriceLine]
    check_in_time: str = Field(examples=["2 pm"])
    check_out_time: str = Field(examples=["11 am"])
    books_instantly: bool
    contact_name: str
    message: str
    expires_at: datetime | None = Field(description="When a hold or a request runs out")
    cancellation: Cancellation | None = Field(description="Null when it is too late to cancel")
    payment: PaymentSummary | None
    arrival: Arrival | None
