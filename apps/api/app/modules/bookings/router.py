from typing import Any
from uuid import UUID

from fastapi import APIRouter

from app.core.auth import PrincipalDep
from app.core.db import SessionDep
from app.core.errors import ErrorBody
from app.modules.bookings import service
from app.modules.bookings.schemas import CancelRequest, NewBooking, PayRequest, Trip, TripDetail

Responses = dict[int | str, dict[str, Any]]


def problem(description: str) -> dict[str, Any]:
    return {"model": ErrorBody, "description": description}


SIGNED_IN: Responses = {
    401: problem("Not signed in"),
    422: problem("Something in the request isn't valid"),
    503: problem("Sign-in can't be checked right now"),
}
MISSING: Responses = {404: problem("No such booking, or it belongs to someone else")}

router = APIRouter(prefix="/bookings", tags=["bookings"], responses=SIGNED_IN)


@router.post(
    "",
    operation_id="createBooking",
    status_code=201,
    responses={
        404: problem("Home not listed"),
        409: problem("Dates taken, too many guests, own home, or too many holds"),
    },
)
async def create_booking(session: SessionDep, person: PrincipalDep, new: NewBooking) -> TripDetail:
    """Holds the dates for 15 minutes, at a fixed price."""
    return await service.hold(session, person, new)


@router.get("", operation_id="listTrips")
async def list_trips(session: SessionDep, person: PrincipalDep) -> list[Trip]:
    """The signed-in person's trips, earliest first."""
    return await service.list_trips(session, person)


@router.get("/{booking_id}", operation_id="getTrip", responses=MISSING)
async def get_trip(session: SessionDep, person: PrincipalDep, booking_id: UUID) -> TripDetail:
    """One trip. The address and arrival details appear once it is confirmed."""
    return await service.get_trip(session, person, booking_id)


@router.post(
    "/{booking_id}/pay",
    operation_id="payForBooking",
    responses=MISSING
    | Responses({402: problem("Payment declined"), 409: problem("The hold ran out")}),
)
async def pay(
    session: SessionDep, person: PrincipalDep, booking_id: UUID, details: PayRequest
) -> TripDetail:
    """Pays with test money. Safe to repeat: nobody is charged twice."""
    return await service.pay(session, person, booking_id, details)


@router.post(
    "/{booking_id}/cancel",
    operation_id="cancelBooking",
    responses=MISSING | Responses({409: problem("Too late, or the refund has changed")}),
)
async def cancel(
    session: SessionDep, person: PrincipalDep, booking_id: UUID, request: CancelRequest
) -> TripDetail:
    return await service.cancel(session, person, booking_id, request.expected_refund_minor)


@router.post(
    "/{booking_id}/accept",
    operation_id="acceptBooking",
    status_code=204,
    responses=MISSING | Responses({409: problem("Not waiting for an answer")}),
)
async def accept(session: SessionDep, person: PrincipalDep, booking_id: UUID) -> None:
    """For the host of the home."""
    await service.answer(session, person, booking_id, accept=True)


@router.post(
    "/{booking_id}/decline",
    operation_id="declineBooking",
    status_code=204,
    responses=MISSING | Responses({409: problem("Not waiting for an answer")}),
)
async def decline(session: SessionDep, person: PrincipalDep, booking_id: UUID) -> None:
    """For the host of the home. The guest gets everything back."""
    await service.answer(session, person, booking_id, accept=False)
