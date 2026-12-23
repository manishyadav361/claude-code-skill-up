from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Payment(Base):
    """One attempt to pay for a booking."""

    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint("status in ('pending', 'succeeded', 'failed')", name="payments_status"),
        CheckConstraint("amount > 0", name="payments_amount"),
        CheckConstraint(
            "refunded_amount between 0 and amount "
            "and (refunded_amount = 0 or status = 'succeeded')",
            name="payments_refund",
        ),
        # A failed attempt can be tried again, but nobody can be charged twice.
        Index(
            "payments_one_per_booking",
            "booking_id",
            unique=True,
            postgresql_where=text("status <> 'failed'"),
        ),
        Index("payments_provider_ref", "provider", "provider_ref", unique=True),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    booking_id: Mapped[UUID] = mapped_column(ForeignKey("bookings.id"), index=True)
    provider: Mapped[str] = mapped_column(Text)
    # The provider's own name for this payment. Never card or bank details.
    provider_ref: Mapped[str] = mapped_column(Text)
    method: Mapped[str] = mapped_column(Text)
    amount: Mapped[int] = mapped_column(Integer)
    refunded_amount: Mapped[int] = mapped_column(Integer, server_default="0", default=0)
    status: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PaymentEvent(Base):
    """Events already handled. Providers send the same one more than once."""

    __tablename__ = "payment_events"

    provider: Mapped[str] = mapped_column(Text, primary_key=True)
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
