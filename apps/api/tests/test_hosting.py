from collections.abc import Callable, Iterator
from datetime import date, timedelta
from pathlib import Path
from typing import Any
from uuid import UUID

import httpx
import pytest
from fastapi import FastAPI
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import Principal, get_principal
from app.core.dates import today
from app.core.photos import FolderStore, get_photo_store
from app.modules.availability import CalendarEntry
from app.modules.listings import Listing
from seed.build import GUEST, HOST, HOST_AND_GUEST, NEWCOMER, stable_id
from tests.test_photos import SAMPLE

pytestmark = [pytest.mark.integration, pytest.mark.usefixtures("seeded_app")]

LAKE_HOUSE = stable_id("lake-house")
CONTACT = {"method": "upi", "contact_name": "Test Guest", "contact_phone": "+91 00000 00000"}
READY = {
    "address": "12 Jetty Road, Kumarakom",
    "title": "Small house by the jetty",
    "description": "Two quiet rooms, a shaded yard and the ferry close by.",
    "weekday_price": 3000,
    "weekend_price": 3500,
}
Act = Callable[[str], None]


@pytest.fixture
def act_as(app: FastAPI, tmp_path: Path) -> Iterator[Act]:
    def switch(user_id: str) -> None:
        app.dependency_overrides[get_principal] = lambda: Principal(id=user_id, name="Test")

    app.dependency_overrides[get_photo_store] = lambda: FolderStore(tmp_path)
    switch(HOST)
    yield switch


async def call(
    client: httpx.AsyncClient, method: str, path: str, body: Any = None, status: int = 200
) -> Any:
    response = await client.request(method, f"/v1{path}", json=body)
    assert response.status_code == status, response.text
    return response.json() if response.content else None


async def add_photo(client: httpx.AsyncClient, home_id: str, data: bytes | None = None) -> Any:
    response = await client.post(
        f"/v1/hosting/homes/{home_id}/photos",
        content=data or SAMPLE.read_bytes(),
        headers={"Content-Type": "image/jpeg"},
    )
    return response.json() | {"http": response.status_code}


async def add_draft(client: httpx.AsyncClient) -> Any:
    body = {"place_slug": "kumarakom", "kind": "house"}
    return await call(client, "POST", "/hosting/homes", body, 201)


async def book_lake_house(client: httpx.AsyncClient, start: date, nights: int = 3) -> Any:
    stay = {"check_in": str(start), "check_out": str(start + timedelta(nights)), "guests": 2}
    trip = await call(client, "POST", "/bookings", {"home_id": str(LAKE_HOUSE)} | stay, 201)
    return await call(client, "POST", f"/bookings/{trip['id']}/pay", CONTACT)


def count_files(folder: Path) -> int:
    return len(list(folder.iterdir()))


def quiet_day() -> date:
    """A Monday long after any sample booking."""
    day = today() + timedelta(days=400)
    return day - timedelta(days=day.weekday())


async def test_a_new_host_adds_a_home_that_guests_can_then_find(
    client: httpx.AsyncClient, act_as: Act
) -> None:
    act_as(NEWCOMER)
    home = await add_draft(client)
    path = f"/hosting/homes/{home['id']}"
    assert home["status"] == "draft"
    await call(client, "GET", f"/homes/{home['id']}", status=404)
    problem = await call(client, "POST", f"{path}/list", status=409)
    assert problem["code"] == "not_ready"

    await call(client, "PATCH", path, READY)
    await add_photo(client, home["id"])
    listed = await call(client, "POST", f"{path}/list")
    assert (listed["status"], listed["missing"]) == ("listed", [])
    public = await call(client, "GET", f"/homes/{home['id']}")
    assert public["title"] == READY["title"]
    assert "address" not in public
    picture = await client.get(f"/v1{listed['photos'][0]['url']}")
    assert picture.headers["content-type"] == "image/jpeg"

    await call(client, "POST", f"{path}/pause")
    await call(client, "GET", f"/homes/{home['id']}", status=404)


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("GET", "", None),
        ("PATCH", "", {"title": "Taken over"}),
        ("DELETE", "", None),
        ("POST", "/list", None),
        ("POST", "/pause", None),
        ("PUT", "/photos", {"photos": []}),
        ("PUT", "/nights", {"first_night": "2099-01-01", "last_night": "2099-01-01", "price": 200}),
    ],
)
async def test_nobody_can_touch_someone_elses_home(
    client: httpx.AsyncClient, act_as: Act, method: str, path: str, body: Any
) -> None:
    act_as(HOST_AND_GUEST)
    if body and "first_night" in body:
        body = body | dict.fromkeys(("first_night", "last_night"), str(quiet_day()))
    await call(client, method, f"/hosting/homes/{LAKE_HOUSE}{path}", body, 404)


async def test_only_the_host_sees_a_reservation(client: httpx.AsyncClient, act_as: Act) -> None:
    act_as(GUEST)
    trip = await book_lake_house(client, quiet_day())
    path = f"/hosting/reservations/{trip['id']}"
    await call(client, "GET", path, status=404)
    await call(client, "POST", f"{path}/cancel", status=404)
    act_as(HOST)
    seen = await call(client, "GET", path)
    assert seen["contact_phone"] == CONTACT["contact_phone"]


async def test_the_payout_leaves_out_tax_and_a_cancelled_guest_gets_everything(
    client: httpx.AsyncClient, act_as: Act
) -> None:
    act_as(GUEST)
    trip = await book_lake_house(client, quiet_day())
    act_as(HOST)
    path = f"/hosting/reservations/{trip['id']}"
    seen = await call(client, "GET", path)
    tax = trip["lines"][-1]["amount"]["minor"]
    assert seen["payout"]["minor"] == trip["total"]["minor"] - tax

    await call(client, "POST", f"{path}/cancel", status=204)
    ended = await call(client, "GET", path)
    assert (ended["stage"], ended["payout"]["minor"]) == ("cancelled_by_host", 0)
    assert ended["contact_phone"] is None
    assert ended["refunded"] == trip["total"]
    problem = await call(client, "POST", f"{path}/cancel", status=409)
    assert problem["code"] == "cannot_cancel"


async def test_a_month_counts_only_what_belongs_to_it(
    client: httpx.AsyncClient, act_as: Act, session: AsyncSession
) -> None:
    first = (quiet_day() + timedelta(days=40)).replace(day=1)
    act_as(GUEST)
    # Two nights before the month begins, and three inside it.
    across = await book_lake_house(client, first - timedelta(days=2), 5)
    inside = await book_lake_house(client, first + timedelta(days=9), 2)
    await session.execute(
        update(Listing).where(Listing.id == LAKE_HOUSE).values(books_instantly=False)
    )
    waiting = await book_lake_house(client, first + timedelta(days=60), 2)
    act_as(HOST)
    month = await call(client, "GET", f"/hosting/reservations?month={first}&home_id={LAKE_HOUSE}")
    numbers = month["numbers"]
    assert {item["id"] for item in month["items"]} == {across["id"], inside["id"], waiting["id"]}
    assert month["items"][0]["id"] == waiting["id"]
    assert numbers["nights_booked"] == 3 + 2
    assert numbers["payout_bookings"] == 1
    assert numbers["requests"] == 1
    only = await call(client, "GET", f"/hosting/reservations?month={first}&tab=requests")
    assert [item["id"] for item in only["items"]] == [waiting["id"]]


async def test_earnings_add_up(client: httpx.AsyncClient, act_as: Act) -> None:
    act_as(HOST)
    year = await call(client, "GET", "/hosting/earnings")
    total = year["earned"]["minor"] + year["expected"]["minor"]
    assert total > 0
    assert sum(month["payout"]["minor"] for month in year["months"]) == total
    assert sum(home["payout"]["minor"] for home in year["homes"]) == total


async def test_a_night_price_reaches_the_quote_the_search_and_its_order(
    client: httpx.AsyncClient, act_as: Act
) -> None:
    act_as(HOST)
    monday = quiet_day()
    stay = f"check_in={monday}&check_out={monday + timedelta(days=2)}&guests=2"
    before = await call(client, "GET", f"/homes/{LAKE_HOUSE}/quote?{stay}")
    night = {"first_night": str(monday), "last_night": str(monday)}
    nights = f"/hosting/homes/{LAKE_HOUSE}/nights"
    await call(client, "PUT", nights, night | {"price": 100}, 204)
    after = await call(client, "GET", f"/homes/{LAKE_HOUSE}/quote?{stay}")
    assert after["lines"][0]["amount"]["minor"] < before["lines"][0]["amount"]["minor"]

    search = f"/homes?place=kumarakom&sort=price&limit=50&{stay}"
    found = (await call(client, "GET", search))["items"]
    prices = [home["price"]["amount"]["minor"] for home in found]
    assert prices == sorted(prices)
    lake = next(home for home in found if home["id"] == str(LAKE_HOUSE))
    assert lake["price"]["amount"] == after["total"]

    await call(client, "PUT", nights, night | {"price": None}, 204)
    assert await call(client, "GET", f"/homes/{LAKE_HOUSE}/quote?{stay}") == before


async def test_opening_one_night_keeps_the_rest_of_a_block(
    client: httpx.AsyncClient, act_as: Act, session: AsyncSession
) -> None:
    act_as(HOST)
    monday = quiet_day()

    async def close(first: int, last: int, is_blocked: bool, status: int = 204) -> None:
        nights = {
            "first_night": str(monday + timedelta(first)),
            "last_night": str(monday + timedelta(last)),
            "is_blocked": is_blocked,
        }
        await call(client, "PUT", f"/hosting/homes/{LAKE_HOUSE}/nights", nights, status)

    async def list_closed() -> list[int]:
        calendar = await call(client, "GET", f"/hosting/calendar?start={monday}")
        lake = next(home for home in calendar["homes"] if home["id"] == str(LAKE_HOUSE))
        return [i for i, night in enumerate(lake["nights"]) if night["state"] == "blocked"]

    await close(0, 4, True)
    await close(3, 6, True)
    assert await list_closed() == [0, 1, 2, 3, 4, 5, 6]
    await close(2, 2, False)
    assert await list_closed() == [0, 1, 3, 4, 5, 6]

    act_as(GUEST)
    await book_lake_house(client, monday + timedelta(days=2), 1)
    act_as(HOST)
    await close(1, 3, True, 409)
    assert await list_closed() == [0, 1, 3, 4, 5, 6]
    kinds = await session.scalars(
        select(CalendarEntry.kind).where(
            CalendarEntry.listing_id == LAKE_HOUSE, CalendarEntry.kind == "booking"
        )
    )
    assert kinds.first()


async def test_the_public_point_ignores_small_corrections(
    client: httpx.AsyncClient, act_as: Act, session: AsyncSession
) -> None:
    act_as(NEWCOMER)
    home = await add_draft(client)
    path = f"/hosting/homes/{home['id']}"

    async def move(north: float) -> tuple[float, float]:
        spot = {"lat": home["spot"]["lat"] + north, "lng": home["spot"]["lng"]}
        await call(client, "PATCH", path, {"spot": spot})
        row = await session.get_one(Listing, UUID(home["id"]), populate_existing=True)
        assert abs(row.lat - row.public_lat) > 0.0009
        return row.public_lat, row.public_lng

    first = await move(0.0002)
    assert await move(0.0004) == first
    assert await move(0.02) != first
    problem = await call(client, "PATCH", path, {"spot": {"lat": 28.6, "lng": 77.2}}, 409)
    assert problem["code"] == "too_far"


async def test_changing_only_the_name_keeps_everything_else(
    client: httpx.AsyncClient, act_as: Act
) -> None:
    act_as(HOST)
    path = f"/hosting/homes/{LAKE_HOUSE}"
    before = await call(client, "GET", path)
    await call(client, "PATCH", path, {"title": "House by the quiet lake"})
    after = await call(client, "GET", path)
    assert after == before | {"title": "House by the quiet lake"}


async def test_a_listed_home_keeps_what_guests_need(client: httpx.AsyncClient, act_as: Act) -> None:
    act_as(HOST)
    path = f"/hosting/homes/{LAKE_HOUSE}"
    problem = await call(client, "PATCH", path, {"title": ""}, 409)
    assert problem["code"] == "must_stay_complete"
    problem = await call(client, "DELETE", path, status=409)
    assert problem["code"] == "not_a_draft"


async def test_photos_can_be_ordered_and_removed(
    client: httpx.AsyncClient, act_as: Act, tmp_path: Path
) -> None:
    act_as(NEWCOMER)
    home = await add_draft(client)
    for _ in range(3):
        home = await add_photo(client, home["id"])
    one, two, three = (photo["url"] for photo in home["photos"])
    path = f"/hosting/homes/{home['id']}/photos"
    keep = {"photos": [{"url": three, "alt": "The yard"}, {"url": one}]}
    problem = await call(client, "PUT", path, keep, 409)
    assert problem["code"] == "photos_changed"
    changed = await call(client, "PUT", path, keep | {"removed": [two]})
    assert [photo["url"] for photo in changed["photos"]] == [three, one]
    assert count_files(tmp_path) == 2

    await call(client, "DELETE", f"/hosting/homes/{home['id']}", status=204)
    assert count_files(tmp_path) == 0


async def test_refuses_a_file_that_is_not_a_photo(client: httpx.AsyncClient, act_as: Act) -> None:
    act_as(NEWCOMER)
    home = await add_draft(client)
    assert (await add_photo(client, home["id"], b"<script>"))["code"] == "bad_photo"
    assert (await add_photo(client, home["id"], b"a" * 4_000_001))["http"] == 413
    for name in ("..%2F..%2Fpyproject.toml", "x.jpg"):
        assert (await client.get(f"/v1/photos/{name}")).status_code == 404
