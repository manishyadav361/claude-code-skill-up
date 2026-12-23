"""How a booking moves from a hold to a finished trip.

Every change locks the home first and then the booking, always in that order, so two requests can
never wait for each other.
"""

from datetime import timedelta
from uuid import UUID

from sqlalchemy import ColumnElement, true
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import Principal
from app.core.dates import now, today
from app.core.errors import AppError
from app.core.money import Money
from app.modules.availability import claim, keep, release
from app.modules.bookings import repository
from app.modules.bookings.models import Booking
from app.modules.bookings.schemas import (
    Arrival,
    Cancellation,
    ExactPoint,
    NewBooking,
    PaymentSummary,
    PayRequest,
    Stage,
    Trip,
    TripDetail,
)
from app.modules.listings import HomeSummary, Listing, get_quote, lock_listing, summarise_homes
from app.modules.payments import (
    PaymentMethod,
    ProviderEvent,
    charge,
    get_paid,
    record,
    refund,
)
from app.modules.pricing import price_lines, refund_for_guest, refund_terms
from app.modules.users import ensure_user

HOLD_TIME = timedelta(minutes=15)
ANSWER_TIME = timedelta(hours=24)
MAX_HOLDS = 3
CHECK_IN_TIME, CHECK_OUT_TIME = "2 pm", "11 am"


def get_stage(booking: Booking) -> Stage:
    if booking.status != "confirmed":
        return Stage(booking.status)
    if today() < booking.check_in:
        return Stage.UPCOMING
    return Stage.STAYING if today() < booking.check_out else Stage.COMPLETED


def _not_found() -> AppError:
    # The same answer for someone else's booking, so ids can't be tested.
    return AppError(404, "booking_not_found", "We can't find that booking.")


async def _open(session: AsyncSession, booking_id: UUID) -> tuple[Booking, Listing]:
    """Locks a booking and its home, after ending it if its time ran out."""
    seen = await repository.get(session, booking_id)
    if seen is None:
        raise _not_found()
    listing = await lock_listing(session, seen.listing_id)
    booking = await repository.get(session, booking_id, lock=True)
    if booking is None:
        raise _not_found()
    if booking.expires_at and booking.expires_at <= now():
        await finish(session, booking, "expired", booking.total_amount)
    return booking, listing


async def _open_as_guest(
    session: AsyncSession, person: Principal, booking_id: UUID
) -> tuple[Booking, Listing]:
    booking, listing = await _open(session, booking_id)
    if booking.guest_id != person.id:
        raise _not_found()
    return booking, listing


async def open_as_host(
    session: AsyncSession, person: Principal, booking_id: UUID
) -> tuple[Booking, Listing]:
    booking, listing = await _open(session, booking_id)
    if listing.host_id != person.id:
        raise _not_found()
    return booking, listing


async def finish(session: AsyncSession, booking: Booking, status: str, give_back: int) -> None:
    """Ends a live booking: frees the nights and refunds what is due."""
    entry_id = booking.calendar_entry_id
    booking.status, booking.calendar_entry_id, booking.expires_at = status, None, None
    await session.flush()
    if entry_id:
        await release(session, entry_id)
    await refund(session, booking.id, give_back)


async def end_overdue(session: AsyncSession, where: ColumnElement[bool] | None = None) -> int:
    """Ends holds and requests that ran out. Unanswered requests are refunded in full."""
    overdue = await repository.list_overdue(session, true() if where is None else where)
    for booking in overdue:
        await _open(session, booking.id)
        # Lets go of this home before locking the next one.
        await session.commit()
    return len(overdue)


async def end_overdue_at(session: AsyncSession, listing: Listing) -> None:
    """The same for one home that is already locked."""
    for booking in await repository.list_overdue(session, Booking.listing_id == listing.id):
        await _open(session, booking.id)


async def hold(session: AsyncSession, person: Principal, new: NewBooking) -> TripDetail:
    await ensure_user(session, person)
    listing = await lock_listing(session, new.home_id)
    if listing.host_id == person.id:
        raise AppError(409, "own_home", "This is your own home, so you can't book it.")
    await end_overdue_at(session, listing)

    others = 0
    for held in await repository.list_holds(session, person.id):
        if held.listing_id != listing.id:
            others += 1
        elif (held.check_in, held.check_out, held.guests) == (
            new.check_in,
            new.check_out,
            new.guests,
        ):
            # Going back and pressing Reserve again.
            await session.commit()
            return await _describe(session, held, listing)
        else:
            await finish(session, held, "expired", 0)
    if others >= MAX_HOLDS:
        raise AppError(
            409, "too_many_holds", f"You can hold {MAX_HOLDS} homes at once. Finish one first."
        )

    quote = await get_quote(session, listing.id, new)
    until = now() + HOLD_TIME
    entry_id = await claim(session, listing.id, new.check_in, new.check_out, until)
    if entry_id is None:
        raise AppError(409, "dates_taken", "Those dates are taken. Try different ones.")
    booking = Booking(
        listing_id=listing.id,
        guest_id=person.id,
        calendar_entry_id=entry_id,
        status="held",
        expires_at=until,
        check_in=new.check_in,
        check_out=new.check_out,
        guests=new.guests,
        stay_amount=quote.stay_minor,
        cleaning_amount=quote.cleaning_minor,
        tax_amount=quote.tax_minor,
        total_amount=quote.total.minor,
        free_cancellation_days=listing.free_cancellation_days,
    )
    session.add(booking)
    await session.commit()
    return await _describe(session, booking, listing)


async def pay(
    session: AsyncSession, person: Principal, booking_id: UUID, details: PayRequest
) -> TripDetail:
    booking, listing = await _open_as_guest(session, person, booking_id)
    if booking.status in {"requested", "confirmed"}:
        # Paid already, such as by a double press.
        await session.commit()
        return await _describe(session, booking, listing)
    if booking.status != "held":
        await session.commit()
        raise AppError(409, "hold_ended", "Your hold ran out. Choose your dates again.")
    booking.contact_name = details.contact_name
    booking.contact_phone = details.contact_phone
    booking.message = details.message
    event = await charge(
        session, booking.id, booking.total_amount, details.method, details.test_outcome
    )
    await receive_payment(session, event)
    if event.outcome == "failed":
        raise AppError(
            402, "payment_declined", "The payment was declined and nothing was charged. Try again."
        )
    return await _describe(session, booking, listing)


async def receive_payment(session: AsyncSession, event: ProviderEvent) -> None:
    """The only thing that confirms a booking. Safe to call twice with the same event."""
    payment = await record(session, event)
    if payment and payment.status == "succeeded":
        booking, listing = await _open(session, payment.booking_id)
        # A payment can land just after the hold ran out. Take the nights back if they are free.
        if booking.status in {"held", "expired"}:
            await _settle(session, booking, listing)
        else:
            await refund(session, booking.id, booking.total_amount)
    await session.commit()


async def _settle(session: AsyncSession, booking: Booking, listing: Listing) -> None:
    """The next step after a payment: booked, or waiting for the host."""
    until = None if listing.books_instantly else now() + ANSWER_TIME
    if booking.calendar_entry_id:
        await keep(session, booking.calendar_entry_id, until)
    else:
        await end_overdue_at(session, listing)
        entry_id = await claim(session, listing.id, booking.check_in, booking.check_out, until)
        if entry_id is None:
            await refund(session, booking.id, booking.total_amount)
            return
        booking.calendar_entry_id = entry_id
    booking.status, booking.expires_at = "requested" if until else "confirmed", until


async def cancel(
    session: AsyncSession, person: Principal, booking_id: UUID, expected_refund: int
) -> TripDetail:
    booking, listing = await _open_as_guest(session, person, booking_id)
    options = _cancellation(booking)
    if options is None:
        await session.commit()
        raise AppError(409, "cannot_cancel", "This booking can't be cancelled any more.")
    if options.refund.minor != expected_refund:
        raise AppError(
            409, "refund_changed", f"The refund is now {options.refund.text}. Check and try again."
        )
    await finish(session, booking, "cancelled_by_guest", options.refund.minor)
    await session.commit()
    return await _describe(session, booking, listing)


async def answer(
    session: AsyncSession, person: Principal, booking_id: UUID, *, accept: bool
) -> None:
    booking, _ = await open_as_host(session, person, booking_id)
    if booking.status != "requested" or not booking.calendar_entry_id:
        await session.commit()
        raise AppError(409, "not_waiting", "This request isn't waiting for an answer.")
    if accept:
        await keep(session, booking.calendar_entry_id, None)
        booking.status, booking.expires_at = "confirmed", None
    else:
        await finish(session, booking, "declined", booking.total_amount)
    await session.commit()


async def list_trips(session: AsyncSession, person: Principal) -> list[Trip]:
    await end_overdue(session, Booking.guest_id == person.id)
    bookings = await repository.list_for_guest(session, person.id)
    homes = await summarise_homes(session, {booking.listing_id for booking in bookings})
    return [_trip(booking, homes[booking.listing_id]) for booking in bookings]


async def get_trip(session: AsyncSession, person: Principal, booking_id: UUID) -> TripDetail:
    booking, listing = await _open_as_guest(session, person, booking_id)
    await session.commit()
    return await _describe(session, booking, listing)


def _trip(booking: Booking, home: HomeSummary) -> Trip:
    return Trip(
        id=booking.id,
        stage=get_stage(booking),
        home=home,
        check_in=booking.check_in,
        check_out=booking.check_out,
        guests=booking.guests,
        total=Money.of(booking.total_amount),
    )


def _cancellation(booking: Booking) -> Cancellation | None:
    if get_stage(booking) not in {Stage.HELD, Stage.REQUESTED, Stage.UPCOMING}:
        return None
    terms = refund_terms(booking.check_in, booking.free_cancellation_days)
    amount = refund_for_guest(booking.total_amount, terms, today())
    if booking.status == "requested":
        # The host hasn't agreed to anything yet.
        amount = booking.total_amount
    elif booking.status == "held":
        amount = 0
    return Cancellation(
        refund=Money.of(amount),
        free_until=terms.free_until if terms.free_until and terms.free_until >= today() else None,
        half_until=terms.half_until if terms.half_until and terms.half_until >= today() else None,
    )


async def _describe(session: AsyncSession, booking: Booking, listing: Listing) -> TripDetail:
    homes = await summarise_homes(session, {listing.id})
    payment = (await get_paid(session, {booking.id})).get(booking.id)
    stage = get_stage(booking)
    nights = (booking.check_out - booking.check_in).days
    return TripDetail(
        **dict(_trip(booking, homes[listing.id])),
        reference=booking.id.hex[:8].upper(),
        nights=nights,
        lines=price_lines(nights, booking.stay_amount, booking.cleaning_amount, booking.tax_amount),
        check_in_time=CHECK_IN_TIME,
        check_out_time=CHECK_OUT_TIME,
        books_instantly=listing.books_instantly,
        contact_name=booking.contact_name,
        message=booking.message,
        expires_at=booking.expires_at,
        cancellation=_cancellation(booking),
        payment=PaymentSummary(
            method=PaymentMethod(payment.method),
            paid=Money.of(payment.amount),
            refunded=Money.of(payment.refunded_amount) if payment.refunded_amount else None,
        )
        if payment
        else None,
        arrival=Arrival(
            address=listing.address,
            point=ExactPoint(lat=listing.lat, lng=listing.lng),
            entry_notes=listing.entry_notes,
            wifi_notes=listing.wifi_notes,
        )
        if stage in {Stage.UPCOMING, Stage.STAYING}
        else None,
    )
