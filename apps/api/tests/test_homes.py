import asyncio
from datetime import date, timedelta
from typing import Any
from uuid import uuid4

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import Range
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dates import today
from app.core.db import build_engine
from app.modules.availability import CalendarEntry
from app.modules.listings import Listing
from seed.build import stable_id

pytestmark = [pytest.mark.integration, pytest.mark.usefixtures("seeded_app")]

LAKE_HOUSE = stable_id("lake-house")


def stay_from(start: date, nights: int) -> dict[str, str]:
    return {"check_in": start.isoformat(), "check_out": (start + timedelta(nights)).isoformat()}


def next_friday(after_days: int = 60) -> date:
    day = today() + timedelta(days=after_days)
    return day + timedelta(days=(4 - day.weekday()) % 7)


async def get(client: httpx.AsyncClient, path: str, **params: Any) -> Any:
    response = await client.get(f"/v1{path}", params=params)
    assert response.status_code == 200, response.text
    return response.json()


async def test_a_place_includes_homes_nearby(client: httpx.AsyncClient) -> None:
    found = await get(client, "/homes", place="kumarakom", limit=50)
    places = {home["place"] for home in found["items"]}
    assert {"Kumarakom", "Muhamma"} <= places
    assert "Manali" not in places


async def test_a_stay_shows_the_full_total(client: httpx.AsyncClient) -> None:
    stay = stay_from(next_friday(), 6)
    found = await get(client, "/homes", place="kumarakom", limit=50, **stay)
    home = next(item for item in found["items"] if item["id"] == str(LAKE_HOUSE))
    assert (home["price"]["amount"]["text"], home["price"]["note"]) == ("₹40,005", "for 6 nights")
    quote = await get(client, f"/homes/{LAKE_HOUSE}/quote", guests=2, **stay)
    assert quote["total"] == home["price"]["amount"]


async def test_taken_homes_are_left_out_until_checkout_day(
    client: httpx.AsyncClient, session: AsyncSession
) -> None:
    start = next_friday()
    session.add(
        CalendarEntry(
            listing_id=LAKE_HOUSE, kind="booking", stay=Range(start, start + timedelta(3))
        )
    )
    await session.flush()

    async def is_found(check_in: date) -> bool:
        stay = stay_from(check_in, 1)
        pins = await get(client, "/homes/pins", place="kumarakom", **stay)
        return str(LAKE_HOUSE) in {pin["id"] for pin in pins}

    assert not await is_found(start + timedelta(2))
    assert await is_found(start + timedelta(3))
    taken = await client.get(f"/v1/homes/{LAKE_HOUSE}/quote", params=stay_from(start, 2))
    assert (taken.status_code, taken.json()["code"]) == (409, "dates_taken")


async def test_filters_apply_together(client: httpx.AsyncClient) -> None:
    found = await get(
        client,
        "/homes",
        region="Kerala",
        guests=4,
        amenity=["wifi", "waterfront"],
        free_cancellation=True,
        max_price=6000,
        limit=50,
    )
    assert found["items"]
    for home in found["items"]:
        assert home["region"] == "Kerala"
        assert home["guests"] >= 4
        assert {"wifi", "waterfront"} <= set(home["amenities"])
        assert home["free_cancellation"]
        assert home["price"]["amount"]["minor"] <= 600_000


async def test_price_order_matches_the_totals_people_see(client: httpx.AsyncClient) -> None:
    stay = stay_from(next_friday(), 3)
    found = await get(client, "/homes", region="Kerala", sort="price", limit=50, **stay)
    totals = [home["price"]["amount"]["minor"] for home in found["items"]]
    assert totals == sorted(totals)


async def test_pages_never_repeat_or_skip_a_home(client: httpx.AsyncClient) -> None:
    first = await get(client, "/homes", limit=50)
    pages = [await get(client, "/homes", limit=50, page=n) for n in range(1, first["pages"] + 1)]
    ids = [home["id"] for page in pages for home in page["items"]]
    assert len(ids) == len(set(ids)) == first["total"] == 300


async def test_a_map_area_replaces_the_place(client: httpx.AsyncClient) -> None:
    pins = await get(client, "/homes/pins", place="kumarakom", bounds="77.1,32.1,77.3,32.4")
    assert pins
    assert all(32.1 <= pin["point"]["lat"] <= 32.4 for pin in pins)


async def test_private_details_never_leave_the_public_api(
    client: httpx.AsyncClient, session: AsyncSession
) -> None:
    listing = await session.get_one(Listing, LAKE_HOUSE)
    detail = await client.get(f"/v1/homes/{LAKE_HOUSE}")
    pins = await get(client, "/homes/pins", place="kumarakom")
    pin = next(pin for pin in pins if pin["id"] == str(LAKE_HOUSE))
    for point in (detail.json()["point"], pin["point"]):
        assert point["lat"] != listing.lat
        assert point["lng"] != listing.lng
    for secret in (listing.address, listing.entry_notes, listing.wifi_notes):
        assert secret
        assert secret not in detail.text
    # A tight box around the true point must not find the home either.
    lat, lng = listing.lat, listing.lng
    box = f"{lng - 0.0005},{lat - 0.0005},{lng + 0.0005},{lat + 0.0005}"
    near = await get(client, "/homes/pins", bounds=box)
    assert str(LAKE_HOUSE) not in {pin["id"] for pin in near}


async def test_a_home_page_has_what_it_needs(client: httpx.AsyncClient) -> None:
    home = await get(client, f"/homes/{LAKE_HOUSE}")
    assert home["host"]["name"] == "Anu Thomas"
    assert home["photos"][0]["url"] == "/samples/lake-house.jpg"
    assert home["reviews"]["scores"]["cleanliness"] > 4
    assert len(home["reviews"]["latest"]) == 6


async def test_a_home_without_reviews_says_so(
    client: httpx.AsyncClient, session: AsyncSession
) -> None:
    new_home = await session.scalar(select(Listing.id).where(Listing.review_count == 0).limit(1))
    home = await get(client, f"/homes/{new_home}")
    assert home["reviews"] == {"scores": None, "latest": []}


async def test_places_have_typical_prices(client: httpx.AsyncClient) -> None:
    places = await get(client, "/places")
    assert len(places) == 13
    assert sum(place["homes"] for place in places) == 300
    assert all(place["weekday_price"]["minor"] % 10_000 == 0 for place in places)


async def test_the_calendar_does_not_say_why_nights_are_taken(client: httpx.AsyncClient) -> None:
    calendar = await get(client, f"/homes/{LAKE_HOUSE}/calendar")
    assert calendar["taken"]
    assert all(set(span) == {"start", "end"} for span in calendar["taken"])


async def test_a_big_group_is_told_the_limit(client: httpx.AsyncClient) -> None:
    params = stay_from(next_friday(), 2) | {"guests": "5"}
    response = await client.get(f"/v1/homes/{LAKE_HOUSE}/quote", params=params)
    assert response.status_code == 409
    assert response.json() == {
        "code": "too_many_guests",
        "message": "This home sleeps up to 4. Try fewer guests.",
    }


@pytest.mark.parametrize(
    "params",
    [
        pytest.param({"check_in": "2099-01-01"}, id="one date"),
        pytest.param({"check_in": "2020-01-01", "check_out": "2020-01-03"}, id="past"),
        pytest.param({"check_in": "2099-01-03", "check_out": "2099-01-01"}, id="backwards"),
        pytest.param({"check_in": "2099-01-01", "check_out": "2099-06-01"}, id="too long"),
        pytest.param({"bounds": "1,2,3"}, id="bad map area"),
        pytest.param({"bounds": "nan,nan,nan,nan"}, id="not a number"),
        pytest.param({"guests": "0"}, id="nobody"),
        pytest.param({"amenity": "helipad"}, id="unknown amenity"),
    ],
)
async def test_explains_an_invalid_search(
    client: httpx.AsyncClient, params: dict[str, str]
) -> None:
    response = await client.get("/v1/homes", params=params)
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_request"


@pytest.mark.parametrize(
    ("path", "code"),
    [
        ("/homes?place=atlantis", "place_not_found"),
        (f"/homes/{uuid4()}", "home_not_found"),
        (f"/homes/{uuid4()}/calendar", "home_not_found"),
    ],
)
async def test_missing_things_are_not_found(
    client: httpx.AsyncClient, path: str, code: str
) -> None:
    response = await client.get(f"/v1{path}")
    assert (response.status_code, response.json()["code"]) == (404, code)


async def test_the_database_itself_refuses_an_overlap(database_url: str) -> None:
    """The last line of defence, without the lock real bookings take first."""
    engine = build_engine(database_url)
    start = today() + timedelta(days=700)

    def nights(first: int) -> CalendarEntry:
        stay = Range(start + timedelta(first), start + timedelta(first + 3))
        return CalendarEntry(listing_id=LAKE_HOUSE, kind="booking", stay=stay)

    async with AsyncSession(engine) as winner, AsyncSession(engine) as loser:
        winner.add(nights(0))
        await winner.flush()
        loser.add(nights(2))
        waiting = asyncio.create_task(loser.flush())
        await asyncio.sleep(0.1)
        assert not waiting.done()  # It waits to see whether the first one is kept.
        await winner.commit()
        with pytest.raises(IntegrityError):
            await waiting
    await engine.dispose()
