from datetime import date
from uuid import UUID

from sqlalchemy import CheckConstraint, Date, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class NightPrice(Base):
    """A price a host chose for one night, in paise. Other nights use the home's usual prices."""

    __tablename__ = "night_prices"
    __table_args__ = (CheckConstraint("price > 0", name="night_prices_price"),)

    listing_id: Mapped[UUID] = mapped_column(
        ForeignKey("listings.id", ondelete="CASCADE"), primary_key=True
    )
    night: Mapped[date] = mapped_column(Date, primary_key=True)
    price: Mapped[int] = mapped_column(Integer)
