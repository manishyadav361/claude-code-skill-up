"""What a host sees about the people staying with them."""

from datetime import date, datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.money import Money
from app.modules.bookings.schemas import Stage
from app.modules.listings import Photo
from app.modules.pricing import PriceLine


class Tab(StrEnum):
    ALL = "all"
    REQUESTS = "requests"
    UPCOMING = "upcoming"
    STAYING = "staying"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class ReservationSort(StrEnum):
    STATUS = "status"
    CHECK_IN = "check_in"
    PAYOUT = "payout"


class ReservationQuery(BaseModel):
    month: date | None = Field(default=None, description="Any day in the month. Now by default.")
    tab: Tab = Tab.ALL
    home_id: UUID | None = None
    sort: ReservationSort = ReservationSort.STATUS


class HostedHome(BaseModel):
    id: UUID
    title: str
    photo: Photo | None


class Reservation(BaseModel):
    id: UUID
    stage: Stage
    arrives_today: bool
    guest_name: str
    home: HostedHome
    check_in: date
    check_out: date
    nights: int
    guests: int
    payout: Money = Field(description="What the host receives, after tax and refunds")


class HostNumbers(BaseModel):
    payout: Money = Field(description="From stays that begin this month")
    payout_bookings: int
    nights_booked: int
    nights_open: int = Field(description="Every night of the month, across listed homes")
    percent_booked: int
    homes: int
    requests: int = Field(description="Waiting for an answer, in any month")
    requests_payout: Money
    arriving: list[str] = Field(description="Guests arriving today")


class TabCount(BaseModel):
    tab: Tab
    count: int


class ReservationMonth(BaseModel):
    month: date
    numbers: HostNumbers
    tabs: list[TabCount]
    homes: list[HostedHome]
    items: list[Reservation] = Field(description="Requests from every month always come too")


class ReservationDetail(Reservation):
    reference: str
    message: str
    contact_name: str
    contact_phone: str | None = Field(description="Given while the booking is confirmed")
    lines: list[PriceLine]
    refunded: Money | None
    answer_by: datetime | None
    can_cancel: bool


class EarningsMonth(BaseModel):
    month: date
    payout: Money
    bookings: int
    nights: int


class EarningsHome(BaseModel):
    home: HostedHome
    payout: Money
    nights: int


class Earnings(BaseModel):
    year: int
    earned: Money = Field(description="From stays that have finished")
    expected: Money = Field(description="From stays still to finish")
    months: list[EarningsMonth]
    homes: list[EarningsHome]
