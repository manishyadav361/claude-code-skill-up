from datetime import date
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, Response

from app.core.auth import PrincipalDep
from app.core.db import SessionDep
from app.core.errors import AppError, ErrorBody
from app.core.photos import MAX_BYTES, PhotoStore, get_photo_store
from app.modules.hosting import calendar, homes
from app.modules.hosting.schemas import (
    HomeChanges,
    HostCalendar,
    HostHome,
    HostHomeCard,
    NewHome,
    NightChanges,
    PhotoChanges,
)

Responses = dict[int | str, dict[str, Any]]


def _problem(description: str) -> dict[str, Any]:
    return {"model": ErrorBody, "description": description}


SIGNED_IN: Responses = {
    401: _problem("Not signed in"),
    422: _problem("Something in the request isn't valid"),
    503: _problem("Sign-in can't be checked right now"),
}
MISSING: Responses = {404: _problem("No such home, or it belongs to someone else")}
JPEG_BODY = {
    "requestBody": {
        "required": True,
        "content": {"image/jpeg": {"schema": {"type": "string", "format": "binary"}}},
    }
}

router = APIRouter(prefix="/hosting", tags=["hosting"], responses=SIGNED_IN)
public_router = APIRouter(tags=["homes"])
StoreDep = Annotated[PhotoStore, Depends(get_photo_store)]


@router.get("/homes", operation_id="listHostHomes")
async def list_homes(session: SessionDep, person: PrincipalDep) -> list[HostHomeCard]:
    """The signed-in host's homes, newest first, with drafts."""
    return await homes.list_homes(session, person)


@router.post(
    "/homes",
    operation_id="createHome",
    status_code=201,
    responses={404: _problem("Place not known"), 409: _problem("Too many drafts")},
)
async def create_home(session: SessionDep, person: PrincipalDep, new: NewHome) -> HostHome:
    """Starts a draft that only its host can see."""
    return await homes.create(session, person, new)


@router.get("/homes/{home_id}", operation_id="getHostHome", responses=MISSING)
async def get_home(session: SessionDep, person: PrincipalDep, home_id: UUID) -> HostHome:
    return await homes.get(session, person, home_id)


@router.patch(
    "/homes/{home_id}",
    operation_id="changeHome",
    responses=MISSING
    | Responses({409: _problem("Too far from the place, or a listed home would lack something")}),
)
async def change_home(
    session: SessionDep, person: PrincipalDep, home_id: UUID, changes: HomeChanges
) -> HostHome:
    """Saves some fields. A listed home changes at once. Bookings already made keep their price."""
    return await homes.change(session, person, home_id, changes)


@router.delete(
    "/homes/{home_id}",
    operation_id="deleteDraftHome",
    status_code=204,
    responses=MISSING | Responses({409: _problem("Not a draft")}),
)
async def delete_draft(
    session: SessionDep, person: PrincipalDep, store: StoreDep, home_id: UUID
) -> None:
    await homes.delete_draft(session, person, home_id, store)


@router.post(
    "/homes/{home_id}/list",
    operation_id="listHome",
    responses=MISSING | Responses({409: _problem("Something is still missing")}),
)
async def list_home(session: SessionDep, person: PrincipalDep, home_id: UUID) -> HostHome:
    """Lets people find and book this home."""
    return await homes.set_listed(session, person, home_id, is_listed=True)


@router.post("/homes/{home_id}/pause", operation_id="pauseHome", responses=MISSING)
async def pause_home(session: SessionDep, person: PrincipalDep, home_id: UUID) -> HostHome:
    """Hides this home. Bookings already made still stand."""
    return await homes.set_listed(session, person, home_id, is_listed=False)


async def _read_photo(request: Request) -> bytes:
    data = bytearray()
    async for part in request.stream():
        data += part
        if len(data) > MAX_BYTES:
            raise AppError(413, "photo_too_large", "That photo is too large. Try a smaller one.")
    return bytes(data)


@router.post(
    "/homes/{home_id}/photos",
    operation_id="addHomePhoto",
    status_code=201,
    openapi_extra=JPEG_BODY,
    responses=MISSING
    | Responses({409: _problem("Too many photos"), 413: _problem("The file is too large")}),
)
async def add_photo(
    session: SessionDep,
    person: PrincipalDep,
    store: StoreDep,
    home_id: UUID,
    photo: Annotated[bytes, Depends(_read_photo)],
) -> HostHome:
    """Adds one JPEG at the end. Hidden details, such as where it was taken, are removed."""
    return await homes.add_photo(session, person, home_id, photo, store)


@router.put(
    "/homes/{home_id}/photos",
    operation_id="changeHomePhotos",
    responses=MISSING
    | Responses({409: _problem("The photos changed meanwhile, or a listed home would have none")}),
)
async def change_photos(
    session: SessionDep,
    person: PrincipalDep,
    store: StoreDep,
    home_id: UUID,
    changes: PhotoChanges,
) -> HostHome:
    """Orders, describes and removes photos. Every photo must be named."""
    return await homes.change_photos(session, person, home_id, changes, store)


@router.get("/calendar", operation_id="getHostCalendar")
async def get_calendar(
    session: SessionDep, person: PrincipalDep, start: Annotated[date | None, Query()] = None
) -> HostCalendar:
    """Two weeks across every home, from this Monday unless told otherwise."""
    return await calendar.get_calendar(session, person, start)


@router.put(
    "/homes/{home_id}/nights",
    operation_id="changeNights",
    status_code=204,
    responses=MISSING | Responses({409: _problem("A guest has some of those nights")}),
)
async def change_nights(
    session: SessionDep, person: PrincipalDep, home_id: UUID, changes: NightChanges
) -> None:
    """Sets a price for some nights, or closes and opens them."""
    await calendar.change_nights(session, person, home_id, changes)


@public_router.get(
    "/photos/{name}",
    operation_id="getPhoto",
    response_class=Response,
    responses={
        200: {"content": {"image/jpeg": {}}},
        404: _problem("No such photo"),
    },
)
async def get_photo(store: StoreDep, name: str) -> Response:
    data = await store.read(name) if homes.PHOTO_NAME.fullmatch(name) else None
    if data is None:
        raise AppError(404, "photo_not_found", "That photo isn't here any more.")
    # A photo's name never gets a different picture.
    return Response(
        data,
        media_type="image/jpeg",
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
