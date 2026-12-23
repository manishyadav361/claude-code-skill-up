from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Double,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    Text,
    func,
    true,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class HomeKind(StrEnum):
    HOUSE = "house"
    COTTAGE = "cottage"
    VILLA = "villa"
    HOUSEBOAT = "houseboat"
    APARTMENT = "apartment"
    ROOM = "room"


class HomeStatus(StrEnum):
    """Only listed homes can be found or booked. Bookings already made always stand."""

    DRAFT = "draft"
    LISTED = "listed"
    PAUSED = "paused"


class Amenity(StrEnum):
    WIFI = "wifi"
    WATERFRONT = "waterfront"
    AIR_CONDITIONING = "air_conditioning"
    PARKING = "parking"
    PETS = "pets"
    KITCHEN = "kitchen"
    MEALS = "meals"
    DESK = "desk"


class Place(Base):
    """A town or valley people search for."""

    __tablename__ = "places"

    slug: Mapped[str] = mapped_column(Text, primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    region: Mapped[str] = mapped_column(Text, index=True)
    lat: Mapped[float] = mapped_column(Double)
    lng: Mapped[float] = mapped_column(Double)


class Listing(Base):
    __tablename__ = "listings"
    __table_args__ = (
        CheckConstraint("guests between 1 and 16", name="listings_guests"),
        CheckConstraint(
            "cleaning_fee >= 0 and (status = 'draft' or (weekday_price > 0 and weekend_price > 0))",
            name="listings_prices",
        ),
        CheckConstraint("status in ('draft', 'listed', 'paused')", name="listings_status"),
        CheckConstraint("free_cancellation_days >= 0", name="listings_free_cancellation"),
        Index("listings_amenities_idx", "amenities", postgresql_using="gin"),
        Index("listings_public_point_idx", "public_lat", "public_lng"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    host_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    place_slug: Mapped[str] = mapped_column(ForeignKey("places.slug"), index=True)
    status: Mapped[str] = mapped_column(Text, default=HomeStatus.DRAFT)
    kind: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text)

    guests: Mapped[int] = mapped_column(SmallInteger)
    bedrooms: Mapped[int] = mapped_column(SmallInteger)
    beds: Mapped[int] = mapped_column(SmallInteger)
    bathrooms: Mapped[int] = mapped_column(SmallInteger)
    amenities: Mapped[list[str]] = mapped_column(ARRAY(Text))
    wifi_mbps: Mapped[int | None] = mapped_column(SmallInteger)

    # Paise. Weekend means Friday and Saturday nights.
    weekday_price: Mapped[int] = mapped_column(Integer)
    weekend_price: Mapped[int] = mapped_column(Integer)
    cleaning_fee: Mapped[int] = mapped_column(Integer)
    # Null means the stay cannot be cancelled for free.
    free_cancellation_days: Mapped[int | None] = mapped_column(SmallInteger)

    # Off means the host answers each request first.
    books_instantly: Mapped[bool] = mapped_column(Boolean, server_default=true())

    # Shared only with someone who has a confirmed booking.
    address: Mapped[str] = mapped_column(Text, server_default="")
    entry_notes: Mapped[str] = mapped_column(Text, server_default="")
    wifi_notes: Mapped[str] = mapped_column(Text, server_default="")

    # The exact point is shared only after a booking. Search and maps use the public one, because
    # searching by the exact point would let someone narrow it down.
    lat: Mapped[float] = mapped_column(Double)
    lng: Mapped[float] = mapped_column(Double)
    public_lat: Mapped[float] = mapped_column(Double)
    public_lng: Mapped[float] = mapped_column(Double)

    # Kept here so search can sort without reading every review.
    rating: Mapped[Decimal] = mapped_column(Numeric(3, 2), server_default="0")
    review_count: Mapped[int] = mapped_column(Integer, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ListingPhoto(Base):
    __tablename__ = "listing_photos"

    listing_id: Mapped[UUID] = mapped_column(
        ForeignKey("listings.id", ondelete="CASCADE"), primary_key=True
    )
    # The first photo is the cover.
    position: Mapped[int] = mapped_column(SmallInteger, primary_key=True)
    url: Mapped[str] = mapped_column(Text)
    alt: Mapped[str] = mapped_column(Text)
