from datetime import date
from enum import StrEnum
from typing import Self
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.dates import today
from app.core.money import Money
from app.modules.availability import DateSpan
from app.modules.listings.models import Amenity, HomeKind
from app.modules.pricing import StayQuote
from app.modules.reviews import HomeReviews

MAX_NIGHTS = 60


class SortBy(StrEnum):
    BEST = "best"
    PRICE = "price"
    RATING = "rating"


def check_stay(check_in: date, check_out: date) -> None:
    if check_in < today():
        raise ValueError("Check-in can't be in the past")
    if not 1 <= (check_out - check_in).days <= MAX_NIGHTS:
        raise ValueError(f"Stays are between 1 and {MAX_NIGHTS} nights")


class HomeFilters(BaseModel):
    place: str | None = Field(default=None, description="A place slug. Includes homes nearby.")
    region: str | None = None
    check_in: date | None = None
    check_out: date | None = None
    guests: int = Field(default=1, ge=1, le=16)
    kind: list[HomeKind] = []
    amenity: list[Amenity] = Field(default=[], description="Homes must have all of these.")
    free_cancellation: bool = False
    max_price: int | None = Field(default=None, ge=1, le=1_000_000, description="Rupees a night")
    bounds: str | None = Field(
        default=None,
        description="Map area as west,south,east,north. Replaces the place and region.",
        examples=["76.2,9.4,76.6,9.8"],
    )

    @field_validator("bounds")
    @classmethod
    def _check_bounds(cls, value: str | None) -> str | None:
        if value is not None:
            try:
                west, south, east, north = (float(part) for part in value.split(","))
            except ValueError:
                raise ValueError("Use west,south,east,north") from None
            if not (-180 <= west < east <= 180 and -90 <= south < north <= 90):
                raise ValueError("Not a valid map area")
        return value

    @model_validator(mode="after")
    def _check_dates(self) -> Self:
        if (self.check_in is None) != (self.check_out is None):
            raise ValueError("Choose both check-in and check-out")
        if self.check_in and self.check_out:
            check_stay(self.check_in, self.check_out)
        return self

    @property
    def stay(self) -> tuple[date, date] | None:
        return (self.check_in, self.check_out) if self.check_in and self.check_out else None

    @property
    def box(self) -> tuple[float, float, float, float] | None:
        if self.bounds is None:
            return None
        west, south, east, north = (float(part) for part in self.bounds.split(","))
        return west, south, east, north


class HomeSearch(HomeFilters):
    sort: SortBy = SortBy.BEST
    page: int = Field(default=1, ge=1, le=100)
    limit: int = Field(default=20, ge=1, le=50)


class Photo(BaseModel):
    url: str
    alt: str


class Point(BaseModel):
    """Near the home, but not exact. The address is shared after booking."""

    lat: float
    lng: float


class DisplayPrice(BaseModel):
    """With dates, the full total. Without, the lowest nightly price."""

    amount: Money
    note: str = Field(examples=["for 6 nights", "a night"])


class HomeCard(BaseModel):
    id: UUID
    title: str
    place: str
    region: str
    photo: Photo
    price: DisplayPrice
    rating: float
    review_count: int
    guests: int
    bedrooms: int
    amenities: list[Amenity]
    free_cancellation: bool
    point: Point


class HomeResults(BaseModel):
    total: int
    pages: int
    items: list[HomeCard]


class HomePin(BaseModel):
    id: UUID
    title: str
    price: Money
    point: Point


class PlaceSummary(BaseModel):
    slug: str
    name: str
    region: str
    point: Point
    homes: int
    weekday_price: Money = Field(description="Median, to the nearest ₹100")
    weekend_price: Money = Field(description="Median, to the nearest ₹100")
    photo: Photo


class Host(BaseModel):
    name: str
    about: str
    since: int


class HomeDetail(BaseModel):
    id: UUID
    title: str
    kind: HomeKind
    description: str
    place: str
    place_slug: str
    region: str
    photos: list[Photo]
    host: Host
    guests: int
    bedrooms: int
    beds: int
    bathrooms: int
    amenities: list[Amenity]
    wifi_mbps: int | None
    free_cancellation_days: int | None
    books_instantly: bool = Field(description="If not, the host answers each request first")
    price: DisplayPrice
    rating: float
    review_count: int
    reviews: HomeReviews
    point: Point


class HomeCalendar(BaseModel):
    """Nights already taken in the next year."""

    first_day: date
    last_day: date
    taken: list[DateSpan]


class StayRequest(BaseModel):
    check_in: date
    check_out: date
    guests: int = Field(default=1, ge=1, le=16)

    @model_validator(mode="after")
    def _check_dates(self) -> Self:
        check_stay(self.check_in, self.check_out)
        return self


class HomeQuote(StayQuote):
    free_cancellation_until: date | None
    half_refund_until: date | None


class HomeSummary(BaseModel):
    """Enough to recognise a home in a list of trips."""

    id: UUID
    title: str
    place: str
    region: str
    photo: Photo
    rating: float
    review_count: int
    host_name: str
