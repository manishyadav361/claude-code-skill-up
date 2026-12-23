from datetime import date, timedelta
from enum import StrEnum
from typing import Annotated, Self
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.core.dates import today
from app.core.money import Money
from app.modules.bookings import Stage
from app.modules.listings import Amenity, HomeKind, HomeStatus, Photo

MAX_PHOTOS = 20
DAYS_AHEAD = 730


def text_up_to(length: int) -> StringConstraints:
    return StringConstraints(strip_whitespace=True, max_length=length)


NightlyRupees = Annotated[int, Field(ge=100, le=100_000)]


class Section(StrEnum):
    """A step in adding a home."""

    LOCATION = "location"
    ROOMS = "rooms"
    PHOTOS = "photos"
    AMENITIES = "amenities"
    PRICES = "prices"
    RULES = "rules"


class NewHome(BaseModel):
    place_slug: str
    kind: HomeKind


class Spot(BaseModel):
    """The exact place, shown only to the host and to guests with a booking."""

    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class HomeChanges(BaseModel):
    """Only the fields that are sent change."""

    kind: HomeKind = HomeKind.HOUSE
    address: Annotated[str, text_up_to(200)] = ""
    spot: Spot = Spot(lat=0, lng=0)
    guests: int = Field(default=2, ge=1, le=16)
    bedrooms: int = Field(default=1, ge=0, le=20)
    beds: int = Field(default=1, ge=1, le=40)
    bathrooms: int = Field(default=1, ge=0, le=20)
    title: Annotated[str, text_up_to(50)] = ""
    description: Annotated[str, text_up_to(2000)] = ""
    amenities: list[Amenity] = []
    wifi_mbps: int | None = Field(default=None, ge=1, le=10_000)
    weekday_price: NightlyRupees = Field(default=100, description="Rupees")
    weekend_price: NightlyRupees = Field(default=100, description="Rupees, Friday and Saturday")
    cleaning_fee: int = Field(default=0, ge=0, le=50_000, description="Rupees for each stay")
    books_instantly: bool = True
    free_cancellation_days: int | None = Field(default=None, ge=1, le=60)
    entry_notes: Annotated[str, text_up_to(500)] = ""
    wifi_notes: Annotated[str, text_up_to(200)] = ""


class Missing(BaseModel):
    section: Section
    message: str


class HostHome(BaseModel):
    """Everything a host can change, including the private parts."""

    id: UUID
    status: HomeStatus
    missing: list[Missing] = Field(description="What a home still needs before it can be listed")
    place: str
    region: str
    place_spot: Spot
    photos: list[Photo]
    kind: HomeKind
    address: str
    spot: Spot
    guests: int
    bedrooms: int
    beds: int
    bathrooms: int
    title: str
    description: str
    amenities: list[Amenity]
    wifi_mbps: int | None
    weekday_price: int | None = Field(description="Rupees. Null until chosen.")
    weekend_price: int | None
    cleaning_fee: int
    price: Money | None = Field(description="The lowest nightly price, as search shows it")
    books_instantly: bool
    free_cancellation_days: int | None
    entry_notes: str
    wifi_notes: str


class HostHomeCard(BaseModel):
    id: UUID
    status: HomeStatus
    title: str
    place: str
    region: str
    photo: Photo | None
    price: Money | None
    rating: float
    review_count: int
    missing: int


class PhotoText(BaseModel):
    url: str
    alt: Annotated[str, text_up_to(150)] = ""


class PhotoChanges(BaseModel):
    photos: list[PhotoText] = Field(max_length=MAX_PHOTOS, description="In order, cover first")
    removed: list[str] = Field(default=[], max_length=MAX_PHOTOS)


class NightState(StrEnum):
    FREE = "free"
    BLOCKED = "blocked"
    TAKEN = "taken"


class PriceRange(BaseModel):
    low: Money
    high: Money


class HostNight(BaseModel):
    day: date
    price: Money
    rupees: int
    has_own_price: bool = Field(description="Set for this night, instead of the usual price")
    similar: PriceRange | None = Field(description="Typical for homes like this nearby")
    state: NightState


class HostStay(BaseModel):
    id: UUID
    guest_name: str
    stage: Stage
    check_in: date
    check_out: date


class CalendarHome(BaseModel):
    id: UUID
    title: str
    status: HomeStatus
    photo: Photo | None
    nights: list[HostNight]
    stays: list[HostStay]


class HostCalendar(BaseModel):
    start: date
    end: date = Field(description="The day after the last one shown")
    today: date
    homes: list[CalendarHome]


class NightChanges(BaseModel):
    """Changes one or more nights. Leave out what should stay as it is."""

    first_night: date
    last_night: date
    price: NightlyRupees | None = Field(default=None, description="Rupees. Null: usual price.")
    is_blocked: bool = False

    @model_validator(mode="after")
    def _check_nights(self) -> Self:
        if not today() <= self.first_night <= self.last_night:
            raise ValueError("Choose nights from today onwards")
        if self.last_night > today() + timedelta(days=DAYS_AHEAD):
            raise ValueError("Choose nights within the next two years")
        if not {"price", "is_blocked"} & self.model_fields_set:
            raise ValueError("Send a price or is_blocked")
        return self
