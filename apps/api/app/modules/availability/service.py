from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import ColumnElement, delete, exists, func, or_, select, update
from sqlalchemy.dialects.postgresql import Range
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import InstrumentedAttribute

from app.modules.availability.models import CalendarEntry


class DateSpan(BaseModel):
    """Nights from `start` up to, but not including, `end`."""

    start: date
    end: date


def _still_counts() -> ColumnElement[bool]:
    return or_(CalendarEntry.expires_at.is_(None), CalendarEntry.expires_at > func.now())


def is_free(
    listing_id: InstrumentedAttribute[UUID] | UUID, check_in: date, check_out: date
) -> ColumnElement[bool]:
    """A filter for homes with every night open."""
    return ~exists().where(
        CalendarEntry.listing_id == listing_id,
        CalendarEntry.stay.overlaps(Range(check_in, check_out)),
        _still_counts(),
    )


async def list_taken(
    session: AsyncSession, listing_id: UUID, start: date, end: date
) -> list[DateSpan]:
    """Taken nights, without saying why they are taken."""
    rows = await session.scalars(
        select(CalendarEntry.stay)
        .where(
            CalendarEntry.listing_id == listing_id,
            CalendarEntry.stay.overlaps(Range(start, end)),
            _still_counts(),
        )
        .order_by(CalendarEntry.stay)
    )
    return [DateSpan(start=row.lower, end=row.upper) for row in rows if row.lower and row.upper]


async def claim(
    session: AsyncSession,
    listing_id: UUID,
    check_in: date,
    check_out: date,
    expires_at: datetime | None,
) -> UUID | None:
    """Takes the nights, or returns None if someone else has any of them."""
    entry = CalendarEntry(
        listing_id=listing_id,
        kind="hold" if expires_at else "booking",
        stay=Range(check_in, check_out),
        expires_at=expires_at,
    )
    try:
        async with session.begin_nested():
            session.add(entry)
    except IntegrityError:
        return None
    return entry.id


async def keep(session: AsyncSession, entry_id: UUID, expires_at: datetime | None) -> None:
    """Holds the nights until a new time, or for good."""
    await session.execute(
        update(CalendarEntry)
        .where(CalendarEntry.id == entry_id)
        .values(kind="hold" if expires_at else "booking", expires_at=expires_at)
    )


async def release(session: AsyncSession, entry_id: UUID) -> None:
    await session.execute(delete(CalendarEntry).where(CalendarEntry.id == entry_id))


class Taken(DateSpan):
    listing_id: UUID
    kind: str


async def list_entries(
    session: AsyncSession, listing_ids: set[UUID], start: date, end: date
) -> list[Taken]:
    """For hosts: taken nights in several homes, with the reason."""
    rows = await session.scalars(
        select(CalendarEntry).where(
            CalendarEntry.listing_id.in_(listing_ids),
            CalendarEntry.stay.overlaps(Range(start, end)),
            _still_counts(),
        )
    )
    return [
        Taken(listing_id=row.listing_id, kind=row.kind, start=row.stay.lower, end=row.stay.upper)
        for row in rows
        if row.stay.lower and row.stay.upper
    ]


async def unblock(session: AsyncSession, listing_id: UUID, start: date, end: date) -> None:
    """Opens these nights. A longer block keeps its nights on either side."""
    blocks = await session.scalars(
        delete(CalendarEntry)
        .where(
            CalendarEntry.listing_id == listing_id,
            CalendarEntry.kind == "block",
            CalendarEntry.stay.overlaps(Range(start, end)),
        )
        .returning(CalendarEntry)
    )
    for lower, upper in [(block.stay.lower, block.stay.upper) for block in blocks]:
        if lower and lower < start:
            _add_block(session, listing_id, lower, start)
        if upper and upper > end:
            _add_block(session, listing_id, end, upper)
    await session.flush()


async def block(session: AsyncSession, listing_id: UUID, start: date, end: date) -> bool:
    """Closes these nights, or returns False if a guest has any of them."""
    try:
        async with session.begin_nested():
            await unblock(session, listing_id, start, end)
            _add_block(session, listing_id, start, end)
    except IntegrityError:
        return False
    return True


def _add_block(session: AsyncSession, listing_id: UUID, start: date, end: date) -> None:
    session.add(CalendarEntry(listing_id=listing_id, kind="block", stay=Range(start, end)))
