"""Adding a home and changing it."""

import logging
import math
import re
import secrets
from uuid import UUID, uuid4

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import Principal
from app.core.errors import AppError
from app.core.money import Money
from app.core.photos import BadPhotoError, PhotoStore, clean_jpeg
from app.modules.hosting.schemas import (
    MAX_PHOTOS,
    HomeChanges,
    HostHome,
    HostHomeCard,
    Missing,
    NewHome,
    PhotoChanges,
    Section,
    Spot,
)
from app.modules.listings import (
    Amenity,
    HomeKind,
    HomeStatus,
    Listing,
    ListingPhoto,
    Photo,
    Place,
    get_covers,
    lock_listing,
)
from app.modules.users import ensure_user

MAX_DRAFTS = 10
MAX_KM_FROM_PLACE = 30
METRES_PER_DEGREE = 111_320
PHOTO_PATH = "/photos/"
PHOTO_NAME = re.compile(r"[0-9a-f]{32}\.jpg")
PRICE_FIELDS = {"weekday_price", "weekend_price", "cleaning_fee"}


logger = logging.getLogger(__name__)


async def open_own_home(session: AsyncSession, person: Principal, home_id: UUID) -> Listing:
    """Locks a home, if it belongs to this person."""
    home = await lock_listing(session, home_id)
    if home.host_id != person.id:
        # The same answer as for a home that doesn't exist.
        raise AppError(404, "home_not_found", "We can't find that home.")
    return home


async def _list_photos(session: AsyncSession, home_id: UUID) -> list[ListingPhoto]:
    rows = await session.scalars(
        select(ListingPhoto)
        .where(ListingPhoto.listing_id == home_id)
        .order_by(ListingPhoto.position)
    )
    return list(rows)


def find_missing(home: Listing, photos: int) -> list[Missing]:
    checks = [
        (len(home.address) >= 5, Section.LOCATION, "Add the address"),
        (photos > 0, Section.PHOTOS, "Add at least one photo"),
        (len(home.title) >= 5, Section.PHOTOS, "Add a title"),
        (len(home.description) >= 20, Section.PHOTOS, "Describe the home"),
        (home.weekday_price > 0 and home.weekend_price > 0, Section.PRICES, "Set your prices"),
    ]
    return [Missing(section=section, message=text) for ok, section, text in checks if not ok]


def _metres_apart(one: Spot, two: Spot) -> float:
    """Close enough for short distances."""
    north = (one.lat - two.lat) * METRES_PER_DEGREE
    east = (one.lng - two.lng) * METRES_PER_DEGREE * math.cos(math.radians(one.lat))
    return math.hypot(north, east)


def _nearby(spot: Spot) -> Spot:
    """A point 150 to 280 metres away in each direction, for the public map."""
    dice = secrets.SystemRandom()

    def move() -> float:
        return dice.choice([-1, 1]) * dice.uniform(0.0014, 0.0025)

    return Spot(lat=spot.lat + move(), lng=spot.lng + move())


def _place_at(home: Listing, spot: Spot, *, is_new: bool = False) -> None:
    moved = is_new or _metres_apart(spot, Spot(lat=home.lat, lng=home.lng)) > 100
    home.lat, home.lng = spot.lat, spot.lng
    if moved:
        # Small corrections keep the same public point. A new one each time would, together,
        # point to the real place.
        public = _nearby(spot)
        home.public_lat, home.public_lng = public.lat, public.lng


async def create(session: AsyncSession, person: Principal, new: NewHome) -> HostHome:
    place = await session.get(Place, new.place_slug)
    if place is None:
        raise AppError(404, "place_not_found", "We don't have homes in that place yet.")
    await ensure_user(session, person)
    drafts = await session.scalar(
        select(func.count()).where(Listing.host_id == person.id, Listing.status == HomeStatus.DRAFT)
    )
    if (drafts or 0) >= MAX_DRAFTS:
        raise AppError(409, "too_many_drafts", "Finish or delete one of your drafts first.")
    home = Listing(
        id=uuid4(),
        host_id=person.id,
        place_slug=place.slug,
        status=HomeStatus.DRAFT,
        kind=new.kind,
        title="",
        description="",
        guests=2,
        bedrooms=1,
        beds=1,
        bathrooms=1,
        amenities=[],
        weekday_price=0,
        weekend_price=0,
        cleaning_fee=0,
        free_cancellation_days=5,
    )
    _place_at(home, Spot(lat=place.lat, lng=place.lng), is_new=True)
    session.add(home)
    await session.commit()
    await session.refresh(home)
    return await describe(session, home)


async def get(session: AsyncSession, person: Principal, home_id: UUID) -> HostHome:
    home = await open_own_home(session, person, home_id)
    return await describe(session, home)


async def change(
    session: AsyncSession, person: Principal, home_id: UUID, changes: HomeChanges
) -> HostHome:
    home = await open_own_home(session, person, home_id)
    for name in changes.model_fields_set - {"spot", "amenities"}:
        value = getattr(changes, name)
        setattr(home, name, value * 100 if name in PRICE_FIELDS else value)
    if "amenities" in changes.model_fields_set:
        home.amenities = sorted(set(changes.amenities))
    if Amenity.WIFI not in home.amenities:
        home.wifi_mbps = None
    if "spot" in changes.model_fields_set:
        place = await session.get_one(Place, home.place_slug)
        distance = _metres_apart(changes.spot, Spot(lat=place.lat, lng=place.lng))
        if distance > MAX_KM_FROM_PLACE * 1000:
            raise AppError(
                409,
                "too_far",
                f"That's more than {MAX_KM_FROM_PLACE} km from {place.name}. Check the map.",
            )
        _place_at(home, changes.spot)
    await _check_still_complete(session, home)
    await session.commit()
    return await describe(session, home)


async def rename(session: AsyncSession, person: Principal, home_id: UUID, title: str) -> HostHome:
    """Change only the name of a home."""
    home = await session.get(Listing, home_id)
    if home is None:
        raise AppError(404, "home_not_found", "We can't find that home.")
    home.title = title.strip()
    await session.flush()
    logger.info("Home at %s renamed by %s", home.address, person.id)
    return await describe(session, home)


async def _check_still_complete(session: AsyncSession, home: Listing) -> None:
    """A home people can already find must keep everything they need to choose it."""
    if home.status != HomeStatus.LISTED:
        return
    await session.flush()
    if missing := find_missing(home, len(await _list_photos(session, home.id))):
        raise AppError(409, "must_stay_complete", f"{missing[0].message}. This home is listed.")


async def set_listed(
    session: AsyncSession, person: Principal, home_id: UUID, *, is_listed: bool
) -> HostHome:
    home = await open_own_home(session, person, home_id)
    if is_listed:
        if missing := find_missing(home, len(await _list_photos(session, home.id))):
            raise AppError(409, "not_ready", f"{missing[0].message} before listing this home.")
        home.status = HomeStatus.LISTED
    elif home.status == HomeStatus.LISTED:
        home.status = HomeStatus.PAUSED
    await session.commit()
    return await describe(session, home)


async def delete_draft(
    session: AsyncSession, person: Principal, home_id: UUID, store: PhotoStore
) -> None:
    home = await open_own_home(session, person, home_id)
    if home.status != HomeStatus.DRAFT:
        raise AppError(409, "not_a_draft", "Only drafts can be deleted. Pause this home instead.")
    photos = await _list_photos(session, home.id)
    await session.execute(delete(Listing).where(Listing.id == home.id))
    await session.commit()
    await _delete_files(store, [photo.url for photo in photos])


async def add_photo(
    session: AsyncSession, person: Principal, home_id: UUID, data: bytes, store: PhotoStore
) -> HostHome:
    try:
        picture = clean_jpeg(data)
    except BadPhotoError as problem:
        raise AppError(422, "bad_photo", str(problem)) from problem
    home = await open_own_home(session, person, home_id)
    photos = await _list_photos(session, home.id)
    if len(photos) >= MAX_PHOTOS:
        raise AppError(409, "too_many_photos", f"A home can have {MAX_PHOTOS} photos.")
    name = f"{uuid4().hex}.jpg"
    await store.save(name, picture)
    session.add(
        ListingPhoto(listing_id=home.id, position=len(photos), url=PHOTO_PATH + name, alt="")
    )
    await session.commit()
    return await describe(session, home)


async def change_photos(
    session: AsyncSession,
    person: Principal,
    home_id: UUID,
    changes: PhotoChanges,
    store: PhotoStore,
) -> HostHome:
    home = await open_own_home(session, person, home_id)
    current = [photo.url for photo in await _list_photos(session, home.id)]
    named = [photo.url for photo in changes.photos] + changes.removed
    if sorted(named) != sorted(current):
        raise AppError(409, "photos_changed", "These photos changed somewhere else. Reload first.")
    await session.execute(delete(ListingPhoto).where(ListingPhoto.listing_id == home.id))
    session.add_all(
        ListingPhoto(listing_id=home_id, position=position, url=photo.url, alt=photo.alt)
        for position, photo in enumerate(changes.photos)
    )
    await _check_still_complete(session, home)
    await session.commit()
    await _delete_files(store, changes.removed)
    return await describe(session, home)


async def _delete_files(store: PhotoStore, urls: list[str]) -> None:
    for url in urls:
        # Sample homes share photos that ship with the web app. Those stay.
        if url.startswith(PHOTO_PATH):
            await store.delete(url.removeprefix(PHOTO_PATH))


async def list_homes(session: AsyncSession, person: Principal) -> list[HostHomeCard]:
    rows = (
        await session.execute(
            select(Listing, Place)
            .join(Place, Place.slug == Listing.place_slug)
            .where(Listing.host_id == person.id)
            .order_by(Listing.created_at.desc(), Listing.id)
        )
    ).all()
    covers = await get_covers(session, {home.id for home, _ in rows})
    return [
        HostHomeCard(
            id=home.id,
            status=HomeStatus(home.status),
            title=home.title,
            place=place.name,
            region=place.region,
            photo=covers.get(home.id),
            price=_lowest_price(home),
            rating=float(home.rating),
            review_count=home.review_count,
            missing=len(find_missing(home, home.id in covers)),
        )
        for home, place in rows
    ]


def _lowest_price(home: Listing) -> Money | None:
    lowest = min(home.weekday_price, home.weekend_price)
    return Money.of(lowest) if lowest else None


async def describe(session: AsyncSession, home: Listing) -> HostHome:
    place = await session.get_one(Place, home.place_slug)
    photos = await _list_photos(session, home.id)
    return HostHome(
        id=home.id,
        status=HomeStatus(home.status),
        missing=find_missing(home, len(photos)),
        place=place.name,
        region=place.region,
        place_spot=Spot(lat=place.lat, lng=place.lng),
        photos=[Photo(url=photo.url, alt=photo.alt) for photo in photos],
        kind=HomeKind(home.kind),
        address=home.address,
        spot=Spot(lat=home.lat, lng=home.lng),
        guests=home.guests,
        bedrooms=home.bedrooms,
        beds=home.beds,
        bathrooms=home.bathrooms,
        title=home.title,
        description=home.description,
        amenities=[Amenity(name) for name in home.amenities],
        wifi_mbps=home.wifi_mbps,
        weekday_price=home.weekday_price // 100 or None,
        weekend_price=home.weekend_price // 100 or None,
        cleaning_fee=home.cleaning_fee // 100,
        price=_lowest_price(home),
        books_instantly=home.books_instantly,
        free_cancellation_days=home.free_cancellation_days,
        entry_notes=home.entry_notes,
        wifi_notes=home.wifi_notes,
    )
