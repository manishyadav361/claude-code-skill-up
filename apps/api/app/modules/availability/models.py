from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import DATERANGE, ExcludeConstraint, Range
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class CalendarEntry(Base):
    """Nights a home is taken. Check-out day is free, so one guest can leave as another arrives."""

    __tablename__ = "calendar_entries"
    __table_args__ = (
        # The database itself refuses a double booking, however many requests race.
        ExcludeConstraint(("listing_id", "="), ("stay", "&&"), name="calendar_no_overlap"),
        CheckConstraint(
            "kind in ('booking', 'hold', 'block') and (kind = 'hold') = (expires_at is not null)",
            name="calendar_kind",
        ),
        CheckConstraint(
            "not isempty(stay) and not lower_inf(stay) and not upper_inf(stay)",
            name="calendar_stay",
        ),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    listing_id: Mapped[UUID] = mapped_column(ForeignKey("listings.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(Text)
    stay: Mapped[Range[date]] = mapped_column(DATERANGE)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
