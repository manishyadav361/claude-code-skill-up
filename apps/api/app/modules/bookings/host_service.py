"""Bookings from the host's side."""

from collections.abc import Sequence
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import ColumnElement, Row, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import Principal
from app.core.dates import today
from app.core.errors import AppError
from app.core.money import Money
from app.modules.bookings.host_schemas import (
    Earnings,
    EarningsHome,
    EarningsMonth,
    HostedHome,
    HostNumbers,
    Reservation,
    ReservationDetail,
    ReservationMonth,
    ReservationQuery,
    ReservationSort,
    Tab,
    TabCount,
)
from app.modules.bookings.models import Booking
from app.modules.bookings.schemas import Stage
from app.modules.bookings.service import end_overdue, finish, get_stage, open_as_host
from app.modules.listings import HomeStatus, Listing, get_covers
from app.modules.payments import Payment
from app.modules.pricing import PriceLine
from app.modules.users import User

PaidRow = Row[Booking, str, int]

TAB_OF = {
    Stage.REQUESTED: Tab.REQUESTS,
    Stage.STAYING: Tab.STAYING,
    Stage.UPCOMING: Tab.UPCOMING,
    Stage.COMPLETED: Tab.COMPLETED,
}
TAB_ORDER = [Tab.REQUESTS, Tab.STAYING, Tab.UPCOMING, Tab.COMPLETED, Tab.CANCELLED]
SURE = {Stage.UPCOMING, Stage.STAYING, Stage.COMPLETED}


def _tab(booking: Booking) -> Tab:
    return TAB_OF.get(get_stage(booking), Tab.CANCELLED)


def get_payout(booking: Booking, refunded: int) -> int:
    """The host's share of what the guest paid and did not get back. Tax is passed on."""
    share = booking.stay_amount + booking.cleaning_amount
    if refunded == 0:
        return share
    kept = booking.total_amount - refunded
    return round(share * kept / booking.total_amount / 100) * 100


async def list_own_homes(session: AsyncSession, host_id: str) -> list[Listing]:
    rows = await session.scalars(
        select(Listing).where(Listing.host_id == host_id).order_by(Listing.created_at, Listing.id)
    )
    return list(rows)


async def list_paid(
    session: AsyncSession, host_id: str, *where: ColumnElement[bool]
) -> Sequence[PaidRow]:
    """Paid bookings, with the guest's name and the amount refunded."""
    rows = await session.execute(
        select(Booking, User.name, Payment.refunded_amount)
        .join(Listing, Listing.id == Booking.listing_id)
        .join(User, User.id == Booking.guest_id)
        .join(Payment, (Payment.booking_id == Booking.id) & (Payment.status == "succeeded"))
        .where(Listing.host_id == host_id, *where)
        .order_by(Booking.check_in, Booking.id)
    )
    return rows.all()


def overlaps(start: date, end: date) -> ColumnElement[bool]:
    return (Booking.check_in < end) & (Booking.check_out > start)


def _next_month(month: date) -> date:
    return (month + timedelta(days=32)).replace(day=1)


async def _describe_homes(
    session: AsyncSession, homes: Sequence[Listing]
) -> dict[UUID, HostedHome]:
    covers = await get_covers(session, {home.id for home in homes})
    return {
        home.id: HostedHome(id=home.id, title=home.title, photo=covers.get(home.id))
        for home in homes
    }


def _reservation(booking: Booking, guest: str, refunded: int, home: HostedHome) -> Reservation:
    stage = get_stage(booking)
    return Reservation(
        id=booking.id,
        stage=stage,
        arrives_today=stage is Stage.STAYING and booking.check_in == today(),
        guest_name=guest,
        home=home,
        check_in=booking.check_in,
        check_out=booking.check_out,
        nights=(booking.check_out - booking.check_in).days,
        guests=booking.guests,
        payout=Money.of(get_payout(booking, refunded)),
    )


def _nights_within(booking: Booking, start: date, end: date) -> int:
    return max(0, (min(booking.check_out, end) - max(booking.check_in, start)).days)


def _count(
    rows: Sequence[PaidRow], homes: Sequence[Listing], month: date, end: date
) -> HostNumbers:
    listed = sum(home.status == HomeStatus.LISTED for home in homes)
    paying = [
        amount
        for booking, _, refunded in rows
        if month <= booking.check_in < end
        and booking.status != "requested"
        and (amount := get_payout(booking, refunded)) > 0
    ]
    booked = sum(
        _nights_within(booking, month, end) for booking, _, _ in rows if get_stage(booking) in SURE
    )
    waiting = [get_payout(booking, 0) for booking, _, _ in rows if booking.status == "requested"]
    nights_open = listed * (end - month).days
    return HostNumbers(
        payout=Money.of(sum(paying)),
        payout_bookings=len(paying),
        nights_booked=booked,
        nights_open=nights_open,
        percent_booked=min(100, round(100 * booked / nights_open)) if nights_open else 0,
        homes=listed,
        requests=len(waiting),
        requests_payout=Money.of(sum(waiting)),
        arriving=[
            guest
            for booking, guest, _ in rows
            if booking.status == "confirmed" and booking.check_in == today()
        ],
    )


def _sort(items: list[Reservation], tabs: dict[UUID, Tab], sort: ReservationSort) -> None:
    if sort is ReservationSort.PAYOUT:
        items.sort(key=lambda item: -item.payout.minor)
    elif sort is ReservationSort.STATUS:
        items.sort(key=lambda item: TAB_ORDER.index(tabs[item.id]))


async def get_month(
    session: AsyncSession, person: Principal, query: ReservationQuery
) -> ReservationMonth:
    await end_overdue(session, _is_at_home_of(person.id))
    month = (query.month or today()).replace(day=1)
    end = _next_month(month)
    homes = await list_own_homes(session, person.id)
    rows = await list_paid(
        session,
        person.id,
        or_(overlaps(month, end), Booking.status == "requested", Booking.check_in == today()),
    )
    known = await _describe_homes(session, homes)
    shown = [
        row
        for row in rows
        if (row[0].status == "requested" or _nights_within(row[0], month, end) > 0)
        and query.home_id in {None, row[0].listing_id}
    ]
    tabs = {booking.id: _tab(booking) for booking, _, _ in shown}
    items = [
        _reservation(booking, guest, refunded, known[booking.listing_id])
        for booking, guest, refunded in shown
        if query.tab in {Tab.ALL, tabs[booking.id]}
    ]
    _sort(items, tabs, query.sort)
    return ReservationMonth(
        month=month,
        numbers=_count(rows, homes, month, end),
        tabs=[TabCount(tab=Tab.ALL, count=len(shown))]
        + [TabCount(tab=tab, count=list(tabs.values()).count(tab)) for tab in TAB_ORDER],
        homes=[known[home.id] for home in homes if home.status != HomeStatus.DRAFT],
        items=items,
    )


def _is_at_home_of(host_id: str) -> ColumnElement[bool]:
    return Booking.listing_id.in_(select(Listing.id).where(Listing.host_id == host_id))


async def get_reservation(
    session: AsyncSession, person: Principal, booking_id: UUID
) -> ReservationDetail:
    booking, listing = await open_as_host(session, person, booking_id)
    await session.commit()
    rows = await list_paid(session, person.id, Booking.id == booking.id)
    if not rows:
        # Someone is still at checkout. It isn't a reservation until they pay.
        raise AppError(404, "booking_not_found", "We can't find that booking.")
    _, guest, refunded = rows[0]
    home = (await _describe_homes(session, [listing]))[listing.id]
    base = _reservation(booking, guest, refunded, home)
    nights = f"{base.nights} {'night' if base.nights == 1 else 'nights'}"
    lines = [
        PriceLine(label=nights, amount=Money.of(booking.stay_amount)),
        PriceLine(label="Cleaning", amount=Money.of(booking.cleaning_amount)),
    ]
    return ReservationDetail(
        **dict(base),
        reference=booking.id.hex[:8].upper(),
        message=booking.message,
        contact_name=booking.contact_name,
        contact_phone=booking.contact_phone
        if base.stage in {Stage.UPCOMING, Stage.STAYING}
        else None,
        lines=[line for line in lines if line.amount.minor],
        refunded=Money.of(refunded) if refunded else None,
        answer_by=booking.expires_at,
        can_cancel=base.stage is Stage.UPCOMING,
    )


async def cancel_as_host(session: AsyncSession, person: Principal, booking_id: UUID) -> None:
    booking, _ = await open_as_host(session, person, booking_id)
    if get_stage(booking) is not Stage.UPCOMING:
        await session.commit()
        raise AppError(409, "cannot_cancel", "This booking can't be cancelled any more.")
    await finish(session, booking, "cancelled_by_host", booking.total_amount)
    await session.commit()


async def get_earnings(session: AsyncSession, person: Principal, year: int | None) -> Earnings:
    year = year or today().year
    rows = await list_paid(
        session,
        person.id,
        Booking.check_in >= date(year, 1, 1),
        Booking.check_in < date(year + 1, 1, 1),
        Booking.status != "requested",
    )
    paid = [
        (booking, amount)
        for booking, _, refunded in rows
        if (amount := get_payout(booking, refunded)) > 0
    ]

    def nights(booking: Booking) -> int:
        return (booking.check_out - booking.check_in).days if get_stage(booking) in SURE else 0

    # Money from a late cancellation is certain at once.
    done = sum(a for b, a in paid if get_stage(b) not in {Stage.UPCOMING, Stage.STAYING})
    homes = await list_own_homes(session, person.id)
    known = await _describe_homes(session, homes)
    by_home = [
        EarningsHome(
            home=known[home.id],
            payout=Money.of(sum(a for b, a in paid if b.listing_id == home.id)),
            nights=sum(nights(b) for b, _ in paid if b.listing_id == home.id),
        )
        for home in homes
        if home.status != HomeStatus.DRAFT
    ]
    months = [
        (month, [(b, a) for b, a in paid if b.check_in.month == month]) for month in range(1, 13)
    ]
    return Earnings(
        year=year,
        earned=Money.of(done),
        expected=Money.of(sum(a for _, a in paid) - done),
        months=[
            EarningsMonth(
                month=date(year, month, 1),
                payout=Money.of(sum(a for _, a in inside)),
                bookings=len(inside),
                nights=sum(nights(b) for b, _ in inside),
            )
            for month, inside in months
        ],
        homes=sorted(by_home, key=lambda row: -row.payout.minor),
    )
