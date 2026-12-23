from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy import ColumnElement, Row, Select, func, literal, select, true
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.availability import is_free
from app.modules.listings.models import HomeStatus, Listing, ListingPhoto, Place
from app.modules.listings.schemas import HomeFilters, HomeSearch, SortBy
from app.modules.pricing import special_cost_sql, stay_cost_sql
from app.modules.users import User

NEARBY_METRES = 20_000
MAX_PINS = 300
# A home with few reviews is judged partly by this typical score, so one perfect review
# does not beat fifty very good ones.
TYPICAL_RATING, TYPICAL_WEIGHT = 4.5, 8
RATING_LOST_PER_KM = 0.02

CoverRow = Row[Listing, Place, ListingPhoto]


async def get_place(session: AsyncSession, slug: str) -> Place | None:
    return await session.get(Place, slug)


def _metres_from(place: Place) -> ColumnElement[float]:
    def point(lng: ColumnElement[float], lat: ColumnElement[float]) -> ColumnElement[object]:
        return func.geography(func.ST_SetSRID(func.ST_MakePoint(lng, lat), 4326))

    return func.ST_Distance(
        point(Listing.public_lng.expression, Listing.public_lat.expression),
        point(literal(place.lng), literal(place.lat)),
    )


def _conditions(filters: HomeFilters, place: Place | None) -> list[ColumnElement[bool]]:
    found: list[ColumnElement[bool]] = [
        Listing.status == HomeStatus.LISTED,
        Listing.guests >= filters.guests,
    ]
    if box := filters.box:
        west, south, east, north = box
        found += [
            Listing.public_lng.between(west, east),
            Listing.public_lat.between(south, north),
        ]
    else:
        if place:
            found.append(_metres_from(place) <= NEARBY_METRES)
        if filters.region:
            found.append(Place.region == filters.region)
    if filters.kind:
        found.append(Listing.kind.in_(filters.kind))
    if filters.amenity:
        found.append(Listing.amenities.contains(list(filters.amenity)))
    if filters.free_cancellation:
        found.append(Listing.free_cancellation_days.is_not(None))
    if filters.max_price:
        found.append(
            func.least(Listing.weekday_price, Listing.weekend_price) <= filters.max_price * 100
        )
    if filters.stay:
        found.append(is_free(Listing.id, *filters.stay))
    return found


def _order(sort: SortBy, stay: tuple[date, date] | None, place: Place | None) -> ColumnElement[Any]:
    if sort is SortBy.PRICE:
        if stay is None:
            return func.least(Listing.weekday_price, Listing.weekend_price)
        return stay_cost_sql(
            Listing.weekday_price.expression,
            Listing.weekend_price.expression,
            Listing.cleaning_fee.expression,
            *stay,
        ) + special_cost_sql(
            Listing.id.expression,
            Listing.weekday_price.expression,
            Listing.weekend_price.expression,
            *stay,
        )
    weighted = (Listing.rating * Listing.review_count + TYPICAL_RATING * TYPICAL_WEIGHT) / (
        Listing.review_count + TYPICAL_WEIGHT
    )
    if sort is SortBy.BEST and place:
        weighted -= _metres_from(place) / 1000 * RATING_LOST_PER_KM
    return -weighted


def _with_cover() -> Select[Listing, Place, ListingPhoto]:
    return (
        select(Listing, Place, ListingPhoto)
        .join(Place, Place.slug == Listing.place_slug)
        .join(
            ListingPhoto,
            (ListingPhoto.listing_id == Listing.id) & (ListingPhoto.position == 0),
        )
    )


async def search(
    session: AsyncSession, query: HomeSearch, place: Place | None
) -> tuple[int, list[CoverRow]]:
    conditions = _conditions(query, place)
    total = await session.scalar(
        select(func.count())
        .select_from(Listing)
        .join(Place, Place.slug == Listing.place_slug)
        .where(*conditions)
    )
    rows = await session.execute(
        _with_cover()
        .where(*conditions)
        # The id settles ties, so no home repeats or goes missing between pages.
        .order_by(_order(query.sort, query.stay, place), Listing.id)
        .limit(query.limit)
        .offset((query.page - 1) * query.limit)
    )
    return total or 0, list(rows.all())


async def list_for_map(
    session: AsyncSession, filters: HomeFilters, place: Place | None
) -> list[Listing]:
    rows = await session.scalars(
        select(Listing)
        .join(Place, Place.slug == Listing.place_slug)
        .where(*_conditions(filters, place))
        .order_by(_order(SortBy.BEST, None, place), Listing.id)
        .limit(MAX_PINS)
    )
    return list(rows)


async def list_places(
    session: AsyncSession,
) -> list[Row[Place, Any, Any, Any, ListingPhoto]]:
    prices = (
        select(
            Listing.place_slug,
            func.count().label("homes"),
            func.percentile_cont(0.5).within_group(Listing.weekday_price).label("weekday"),
            func.percentile_cont(0.5).within_group(Listing.weekend_price).label("weekend"),
        )
        .where(Listing.status == HomeStatus.LISTED)
        .group_by(Listing.place_slug)
        .subquery()
    )
    favourite = (
        select(Listing.id)
        .where(Listing.place_slug == Place.slug, Listing.status == HomeStatus.LISTED)
        .order_by(_order(SortBy.RATING, None, None), Listing.id)
        .limit(1)
        .lateral()
    )
    rows = await session.execute(
        select(Place, prices.c.homes, prices.c.weekday, prices.c.weekend, ListingPhoto)
        .join(prices, prices.c.place_slug == Place.slug)
        .join(favourite, true())
        .join(
            ListingPhoto,
            (ListingPhoto.listing_id == favourite.c.id) & (ListingPhoto.position == 0),
        )
        .order_by(Place.region, Place.name)
    )
    return list(rows.all())


async def get_home(
    session: AsyncSession, listing_id: UUID
) -> tuple[Listing, Place, User, list[ListingPhoto]] | None:
    row = (
        await session.execute(
            select(Listing, Place, User)
            .join(Place, Place.slug == Listing.place_slug)
            .join(User, User.id == Listing.host_id)
            .where(Listing.id == listing_id, Listing.status == HomeStatus.LISTED)
        )
    ).one_or_none()
    if row is None:
        return None
    photos = await session.scalars(
        select(ListingPhoto)
        .where(ListingPhoto.listing_id == listing_id)
        .order_by(ListingPhoto.position)
    )
    listing, place, host = row
    return listing, place, host, list(photos)


async def get_listed(session: AsyncSession, listing_id: UUID) -> Listing | None:
    return await session.scalar(
        select(Listing).where(Listing.id == listing_id, Listing.status == HomeStatus.LISTED)
    )


async def lock_listing(session: AsyncSession, listing_id: UUID) -> Listing | None:
    return await session.scalar(
        select(Listing)
        .where(Listing.id == listing_id)
        # Lets other tables keep pointing at this home while it is locked.
        .with_for_update(key_share=True)
        .execution_options(populate_existing=True)
    )


async def list_by_id(
    session: AsyncSession, ids: set[UUID]
) -> list[Row[Listing, Place, ListingPhoto, str]]:
    rows = await session.execute(
        _with_cover()
        .join(User, User.id == Listing.host_id)
        .add_columns(User.name)
        .where(Listing.id.in_(ids))
    )
    return list(rows.all())


async def is_available(session: AsyncSession, listing_id: UUID, stay: tuple[date, date]) -> bool:
    return bool(await session.scalar(select(is_free(listing_id, *stay))))


async def list_covers(session: AsyncSession, ids: set[UUID]) -> list[ListingPhoto]:
    rows = await session.scalars(
        select(ListingPhoto).where(ListingPhoto.listing_id.in_(ids), ListingPhoto.position == 0)
    )
    return list(rows)
