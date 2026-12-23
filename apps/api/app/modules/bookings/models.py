from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Booking(Base):
    """A stay, with the price and refund terms as they were when it was made."""

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint(
            "status in ('held', 'requested', 'confirmed', 'declined', 'expired', "
            "'cancelled_by_guest', 'cancelled_by_host')",
            name="bookings_status",
        ),
        # A live booking always owns its nights, and a finished one never does.
        CheckConstraint(
            "(status in ('held', 'requested', 'confirmed')) = (calendar_entry_id is not null)",
            name="bookings_calendar",
        ),
        CheckConstraint(
            "(status in ('held', 'requested')) = (expires_at is not null)", name="bookings_expiry"
        ),
        CheckConstraint("check_in < check_out and guests between 1 and 16", name="bookings_stay"),
        CheckConstraint(
            "total_amount = stay_amount + cleaning_amount + tax_amount", name="bookings_total"
        ),
        Index("bookings_guest_idx", "guest_id", "check_in"),
        Index("bookings_listing_idx", "listing_id", "check_in"),
        Index("bookings_expiry_idx", "expires_at", postgresql_where=text("expires_at is not null")),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    listing_id: Mapped[UUID] = mapped_column(ForeignKey("listings.id"))
    guest_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    calendar_entry_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("calendar_entries.id"), unique=True
    )
    status: Mapped[str] = mapped_column(Text)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    check_in: Mapped[date] = mapped_column(Date)
    check_out: Mapped[date] = mapped_column(Date)
    guests: Mapped[int] = mapped_column(SmallInteger)

    # Paise.
    stay_amount: Mapped[int] = mapped_column(Integer)
    cleaning_amount: Mapped[int] = mapped_column(Integer)
    tax_amount: Mapped[int] = mapped_column(Integer)
    total_amount: Mapped[int] = mapped_column(Integer)
    free_cancellation_days: Mapped[int | None] = mapped_column(SmallInteger)

    # Seen only by the guest and the host.
    contact_name: Mapped[str] = mapped_column(Text, server_default="", default="")
    contact_phone: Mapped[str] = mapped_column(Text, server_default="", default="")
    message: Mapped[str] = mapped_column(Text, server_default="", default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
