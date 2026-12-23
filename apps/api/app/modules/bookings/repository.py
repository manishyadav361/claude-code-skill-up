from uuid import UUID

from sqlalchemy import ColumnElement, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.bookings.models import Booking
from app.modules.payments import Payment


async def get(session: AsyncSession, booking_id: UUID, *, lock: bool = False) -> Booking | None:
    query = select(Booking).where(Booking.id == booking_id)
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    return await session.scalar(query)


async def list_overdue(session: AsyncSession, where: ColumnElement[bool]) -> list[Booking]:
    rows = await session.scalars(
        select(Booking).where(Booking.expires_at <= func.now(), where).order_by(Booking.id)
    )
    return list(rows)


async def list_holds(session: AsyncSession, guest_id: str) -> list[Booking]:
    rows = await session.scalars(
        select(Booking).where(
            Booking.guest_id == guest_id,
            Booking.status == "held",
            Booking.expires_at > func.now(),
        )
    )
    return list(rows)


async def list_for_guest(session: AsyncSession, guest_id: str) -> list[Booking]:
    """Soonest first. Holds that ended without a payment were never trips."""
    was_paid = exists().where(Payment.booking_id == Booking.id, Payment.status == "succeeded")
    rows = await session.scalars(
        select(Booking)
        .where(Booking.guest_id == guest_id, or_(was_paid, Booking.status == "held"))
        .order_by(Booking.check_in, Booking.id)
    )
    return list(rows)
