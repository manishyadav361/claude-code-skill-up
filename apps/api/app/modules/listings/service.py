from datetime import date, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dates import today
from app.core.errors import AppError
from app.core.money import Money
from app.modules.availability import list_taken
from app.modules.listings import repository
from app.modules.listings.models import Amenity, HomeKind, Listing, ListingPhoto, Place
from app.modules.listings.schemas import (
    DisplayPrice,
    HomeCalendar,
    HomeCard,
    HomeDetail,
    HomeFilters,
    HomePin,
    HomeQuote,
    HomeResults,
    HomeSearch,
    HomeSummary,
    Host,
    Photo,
    PlaceSummary,
    Point,
    StayRequest,
)
from app.modules.pricing import (
    NightlyRate,
    SpecialPrices,
    list_special,
    quote_stay,
    refund_terms,
)
from app.modules.reviews import read_reviews

CALENDAR_DAYS = 365


def _rate(listing: Listing) -> NightlyRate:
    return NightlyRate(listing.weekday_price, listing.weekend_price, listing.cleaning_fee)


def _price(
    listing: Listing, stay: tuple[date, date] | None, special: SpecialPrices | None = None
) -> DisplayPrice:
    if stay is None:
        lowest = min(listing.weekday_price, listing.weekend_price)
        return DisplayPrice(amount=Money.of(lowest), note="a night")
    quote = quote_stay(_rate(listing), *stay, special)
    nights = "1 night" if quote.nights == 1 else f"{quote.nights} nights"
    return DisplayPrice(amount=quote.total, note=f"for {nights}")


async def _special(
    session: AsyncSession, listings: list[Listing], stay: tuple[date, date] | None
) -> dict[UUID, SpecialPrices]:
    if stay is None:
        return {}
    return await list_special(session, {listing.id for listing in listings}, *stay)


def _point(listing: Listing) -> Point:
    return Point(lat=listing.public_lat, lng=listing.public_lng)


def _photo(photo: ListingPhoto) -> Photo:
    return Photo(url=photo.url, alt=photo.alt or "Photo of this home")


def _amenities(listing: Listing) -> list[Amenity]:
    return [Amenity(name) for name in listing.amenities]


async def _find_place(session: AsyncSession, slug: str | None) -> Place | None:
    if slug is None:
        return None
    place = await repository.get_place(session, slug)
    if place is None:
        raise AppError(404, "place_not_found", "We don't have homes in that place yet.")
    return place


async def search_homes(session: AsyncSession, query: HomeSearch) -> HomeResults:
    place = await _find_place(session, query.place)
    total, rows = await repository.search(session, query, place)
    special = await _special(session, [listing for listing, _, _ in rows], query.stay)
    return HomeResults(
        total=total,
        pages=-(-total // query.limit),
        items=[
            HomeCard(
                id=listing.id,
                title=listing.title,
                place=town.name,
                region=town.region,
                photo=_photo(cover),
                price=_price(listing, query.stay, special.get(listing.id)),
                rating=float(listing.rating),
                review_count=listing.review_count,
                guests=listing.guests,
                bedrooms=listing.bedrooms,
                amenities=_amenities(listing),
                free_cancellation=listing.free_cancellation_days is not None,
                point=_point(listing),
            )
            for listing, town, cover in rows
        ],
    )


async def list_pins(session: AsyncSession, filters: HomeFilters) -> list[HomePin]:
    place = await _find_place(session, filters.place)
    listings = await repository.list_for_map(session, filters, place)
    special = await _special(session, listings, filters.stay)
    return [
        HomePin(
            id=listing.id,
            title=listing.title,
            price=_price(listing, filters.stay, special.get(listing.id)).amount,
            point=_point(listing),
        )
        for listing in listings
    ]


def _to_nearest_hundred_rupees(paise: float) -> Money:
    return Money.of(round(paise / 10_000) * 10_000)


async def list_places(session: AsyncSession) -> list[PlaceSummary]:
    return [
        PlaceSummary(
            slug=place.slug,
            name=place.name,
            region=place.region,
            point=Point(lat=place.lat, lng=place.lng),
            homes=homes,
            weekday_price=_to_nearest_hundred_rupees(weekday),
            weekend_price=_to_nearest_hundred_rupees(weekend),
            photo=_photo(photo),
        )
        for place, homes, weekday, weekend, photo in await repository.list_places(session)
    ]


def _not_found() -> AppError:
    return AppError(404, "home_not_found", "This home isn't listed any more.")


async def get_home(session: AsyncSession, listing_id: UUID) -> HomeDetail:
    found = await repository.get_home(session, listing_id)
    if found is None:
        raise _not_found()
    listing, place, host, photos = found
    return HomeDetail(
        id=listing.id,
        title=listing.title,
        kind=HomeKind(listing.kind),
        description=listing.description,
        place=place.name,
        place_slug=place.slug,
        region=place.region,
        photos=[_photo(photo) for photo in photos],
        host=Host(name=host.name, about=host.about, since=host.created_at.year),
        guests=listing.guests,
        bedrooms=listing.bedrooms,
        beds=listing.beds,
        bathrooms=listing.bathrooms,
        amenities=_amenities(listing),
        wifi_mbps=listing.wifi_mbps,
        free_cancellation_days=listing.free_cancellation_days,
        books_instantly=listing.books_instantly,
        price=_price(listing, None),
        rating=float(listing.rating),
        review_count=listing.review_count,
        reviews=await read_reviews(session, listing.id),
        point=_point(listing),
    )


async def get_calendar(session: AsyncSession, listing_id: UUID) -> HomeCalendar:
    if await repository.get_listed(session, listing_id) is None:
        raise _not_found()
    first = today()
    last = first + timedelta(days=CALENDAR_DAYS)
    return HomeCalendar(
        first_day=first,
        last_day=last,
        taken=await list_taken(session, listing_id, first, last),
    )


async def get_quote(session: AsyncSession, listing_id: UUID, stay: StayRequest) -> HomeQuote:
    listing = await repository.get_listed(session, listing_id)
    if listing is None:
        raise _not_found()
    if stay.guests > listing.guests:
        raise AppError(
            409, "too_many_guests", f"This home sleeps up to {listing.guests}. Try fewer guests."
        )
    if not await repository.is_available(session, listing_id, (stay.check_in, stay.check_out)):
        raise AppError(409, "dates_taken", "Those dates are taken. Try different ones.")
    dates = (stay.check_in, stay.check_out)
    special = await _special(session, [listing], dates)
    quote = quote_stay(_rate(listing), *dates, special.get(listing.id))
    terms = refund_terms(stay.check_in, listing.free_cancellation_days)
    return HomeQuote(
        **dict(quote),
        free_cancellation_until=_if_ahead(terms.free_until),
        half_refund_until=_if_ahead(terms.half_until),
    )


def _if_ahead(day: date | None) -> date | None:
    return day if day and day >= today() else None


async def lock_listing(session: AsyncSession, listing_id: UUID) -> Listing:
    """Makes changes to one home's bookings wait their turn."""
    listing = await repository.lock_listing(session, listing_id)
    if listing is None:
        raise _not_found()
    return listing


async def summarise_homes(session: AsyncSession, ids: set[UUID]) -> dict[UUID, HomeSummary]:
    return {
        listing.id: HomeSummary(
            id=listing.id,
            title=listing.title,
            place=place.name,
            region=place.region,
            photo=_photo(cover),
            rating=float(listing.rating),
            review_count=listing.review_count,
            host_name=host,
        )
        for listing, place, cover, host in await repository.list_by_id(session, ids)
    }


async def get_covers(session: AsyncSession, ids: set[UUID]) -> dict[UUID, Photo]:
    """First photos. A draft may not have one yet."""
    return {row.listing_id: _photo(row) for row in await repository.list_covers(session, ids)}
