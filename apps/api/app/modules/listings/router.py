from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.db import SessionDep
from app.core.errors import ErrorBody
from app.modules.listings import service
from app.modules.listings.schemas import (
    HomeCalendar,
    HomeDetail,
    HomeFilters,
    HomePin,
    HomeQuote,
    HomeResults,
    HomeSearch,
    PlaceSummary,
    StayRequest,
)

router = APIRouter(tags=["homes"])

Responses = dict[int | str, dict[str, Any]]
INVALID: Responses = {
    422: {"model": ErrorBody, "description": "Something in the request isn't valid"}
}
MISSING: Responses = {404: {"model": ErrorBody, "description": "Not listed"}}


@router.get("/places", operation_id="listPlaces")
async def list_places(session: SessionDep) -> list[PlaceSummary]:
    """Every place with homes, with typical prices."""
    return await service.list_places(session)


@router.get("/homes", operation_id="searchHomes", responses=INVALID | MISSING)
async def search_homes(session: SessionDep, query: Annotated[HomeSearch, Query()]) -> HomeResults:
    """Homes that match. With dates, only homes free for the whole stay."""
    return await service.search_homes(session, query)


@router.get("/homes/pins", operation_id="listHomePins", responses=INVALID | MISSING)
async def list_pins(session: SessionDep, filters: Annotated[HomeFilters, Query()]) -> list[HomePin]:
    """The same homes for a map, best match first."""
    return await service.list_pins(session, filters)


@router.get("/homes/{home_id}", operation_id="getHome", responses=INVALID | MISSING)
async def get_home(session: SessionDep, home_id: UUID) -> HomeDetail:
    return await service.get_home(session, home_id)


@router.get(
    "/homes/{home_id}/calendar", operation_id="getHomeCalendar", responses=INVALID | MISSING
)
async def get_calendar(session: SessionDep, home_id: UUID) -> HomeCalendar:
    """Nights that are taken, without saying why."""
    return await service.get_calendar(session, home_id)


@router.get(
    "/homes/{home_id}/quote",
    operation_id="getHomeQuote",
    responses=INVALID
    | MISSING
    | Responses({409: {"model": ErrorBody, "description": "Dates taken, or too many guests"}}),
)
async def get_quote(
    session: SessionDep, home_id: UUID, stay: Annotated[StayRequest, Query()]
) -> HomeQuote:
    """The full price of a stay, if it can be booked."""
    return await service.get_quote(session, home_id, stay)
