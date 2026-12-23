"""The host's calendar: who is staying, what each night costs, and which nights are closed."""

from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import Principal
from app.core.dates import today
from app.core.errors import AppError
from app.core.money import Money
from app.modules.availability import block, list_entries, unblock
from app.modules.bookings import Booking, end_overdue_at, get_stage, list_own_homes, list_paid
from app.modules.hosting.homes import open_own_home
from app.modules.hosting.schemas import (
    CalendarHome,
    HostCalendar,
    HostNight,
    HostStay,
    NightChanges,
    NightState,
    PriceRange,
)
from app.modules.listings import HomeStatus, Listing, get_covers
from app.modules.pricing import NightlyRate, list_special, set_special

DAYS_SHOWN = 14
ENOUGH_TO_COMPARE = 4
LIVE = ("requested", "confirmed")
NightlyRates = tuple[NightlyRate, NightlyRate] | None


async def get_calendar(
    session: AsyncSession, person: Principal, start: date | None
) -> HostCalendar:
    start = start or today() - timedelta(days=today().weekday())
    end = start + timedelta(days=DAYS_SHOWN)
    homes = [
        home for home in await list_own_homes(session, person.id) if home.status != HomeStatus.DRAFT
    ]
    ids = {home.id for home in homes}
    covers = await get_covers(session, ids)
    special = await list_special(session, ids, start, end)
    entries = await list_entries(session, ids, start, end)
    paid = await list_paid(
        session,
        person.id,
        Booking.status.in_(LIVE),
        Booking.check_in < end,
        Booking.check_out > start,
    )
    days = [start + timedelta(days=day) for day in range(DAYS_SHOWN)]

    def night(home: Listing, day: date, similar: NightlyRates) -> HostNight:
        own = special.get(home.id, {}).get(day)
        price = own or NightlyRate(home.weekday_price, home.weekend_price, 0).on(day)
        kinds = [e.kind for e in entries if e.listing_id == home.id and e.start <= day < e.end]
        state = NightState.FREE
        if kinds:
            state = NightState.BLOCKED if kinds[0] == "block" else NightState.TAKEN
        return HostNight(
            day=day,
            price=Money.of(price),
            rupees=price // 100,
            has_own_price=own is not None,
            similar=PriceRange(low=Money.of(similar[0].on(day)), high=Money.of(similar[1].on(day)))
            if similar
            else None,
            state=state,
        )

    return HostCalendar(
        start=start,
        end=end,
        today=today(),
        homes=[
            CalendarHome(
                id=home.id,
                title=home.title,
                status=HomeStatus(home.status),
                photo=covers.get(home.id),
                nights=[night(home, day, similar) for day in days],
                stays=[
                    HostStay(
                        id=booking.id,
                        guest_name=guest,
                        stage=get_stage(booking),
                        check_in=booking.check_in,
                        check_out=booking.check_out,
                    )
                    for booking, guest, _ in paid
                    if booking.listing_id == home.id
                ],
            )
            for home in homes
            for similar in [await _find_similar(session, home)]
        ],
    )


def _to_hundred_rupees(paise: float) -> int:
    return round(paise / 10_000) * 10_000


async def _find_similar(session: AsyncSession, home: Listing) -> NightlyRates:
    """The middle half of prices for homes of about this size in the same place."""
    row = (
        await session.execute(
            select(
                func.count(),
                func.percentile_cont(0.25).within_group(Listing.weekday_price),
                func.percentile_cont(0.75).within_group(Listing.weekday_price),
                func.percentile_cont(0.25).within_group(Listing.weekend_price),
                func.percentile_cont(0.75).within_group(Listing.weekend_price),
            ).where(
                Listing.place_slug == home.place_slug,
                Listing.status == HomeStatus.LISTED,
                Listing.host_id != home.host_id,
                Listing.bedrooms.between(home.bedrooms - 1, home.bedrooms + 1),
            )
        )
    ).one()
    count, *prices = row
    if count < ENOUGH_TO_COMPARE:
        return None
    low, high, weekend_low, weekend_high = (_to_hundred_rupees(price) for price in prices)
    return NightlyRate(low, weekend_low, 0), NightlyRate(high, weekend_high, 0)


async def change_nights(
    session: AsyncSession, person: Principal, home_id: UUID, changes: NightChanges
) -> None:
    home = await open_own_home(session, person, home_id)
    start, end = changes.first_night, changes.last_night + timedelta(days=1)
    if "price" in changes.model_fields_set:
        price = changes.price * 100 if changes.price else None
        await set_special(session, home.id, start, end, price)
    if "is_blocked" in changes.model_fields_set:
        if changes.is_blocked:
            await end_overdue_at(session, home)
            if not await block(session, home.id, start, end):
                raise AppError(
                    409,
                    "nights_taken",
                    "A guest has some of those nights, so they can't be closed.",
                )
        else:
            await unblock(session, home.id, start, end)
    await session.commit()
