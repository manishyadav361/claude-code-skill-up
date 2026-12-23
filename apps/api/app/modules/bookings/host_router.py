from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.auth import PrincipalDep
from app.core.db import SessionDep
from app.modules.bookings import host_service as service
from app.modules.bookings.host_schemas import (
    Earnings,
    ReservationDetail,
    ReservationMonth,
    ReservationQuery,
)
from app.modules.bookings.router import MISSING, SIGNED_IN, Responses, problem

router = APIRouter(prefix="/hosting", tags=["hosting"], responses=SIGNED_IN)


@router.get("/reservations", operation_id="listReservations")
async def list_reservations(
    session: SessionDep, person: PrincipalDep, query: Annotated[ReservationQuery, Query()]
) -> ReservationMonth:
    """A month of bookings at the signed-in host's homes, with the numbers for that month."""
    return await service.get_month(session, person, query)


@router.get("/reservations/{booking_id}", operation_id="getReservation", responses=MISSING)
async def get_reservation(
    session: SessionDep, person: PrincipalDep, booking_id: UUID
) -> ReservationDetail:
    return await service.get_reservation(session, person, booking_id)


@router.post(
    "/reservations/{booking_id}/cancel",
    operation_id="cancelReservation",
    status_code=204,
    responses=MISSING | Responses({409: problem("Already begun, or not confirmed")}),
)
async def cancel_reservation(session: SessionDep, person: PrincipalDep, booking_id: UUID) -> None:
    """Cancels a confirmed booking. The guest gets everything back."""
    await service.cancel_as_host(session, person, booking_id)


@router.get("/earnings", operation_id="getEarnings")
async def get_earnings(
    session: SessionDep,
    person: PrincipalDep,
    year: Annotated[int | None, Query(ge=2000, le=2100)] = None,
) -> Earnings:
    """Payouts for a year, by the month each stay begins."""
    return await service.get_earnings(session, person, year)
