from collections import Counter
from datetime import date
from typing import Any

import pytest

from app.core.config import Settings
from seed.__main__ import require_local
from seed.build import NEWCOMER, SHOWCASE, SeedData, build

DAY = date(2027, 1, 15)


@pytest.fixture(scope="module")
def data() -> SeedData:
    return build(DAY)


def test_is_the_same_every_time(data: SeedData) -> None:
    assert build(DAY) == data


def test_has_100_people_and_300_homes(data: SeedData) -> None:
    assert len(data.users) == 100
    assert len(data.listings) == 300


def test_covers_the_situations_worth_designing_for(data: SeedData) -> None:
    hosts = {row["host_id"] for row in data.listings}
    authors = {row["author_id"] for row in data.reviews}
    everyone = {row["id"] for row in data.users}
    taken = Counter(row["listing_id"] for row in data.calendar)
    assert len(hosts) == 34, "every host but the newest has a home"
    assert hosts & authors, "someone both hosts and travels"
    assert everyone - hosts - authors, "someone has done nothing yet"
    assert any(row["review_count"] == 0 for row in data.listings)
    assert any(row["free_cancellation_days"] is None for row in data.listings)
    assert any(len(row["title"]) > 100 for row in data.listings)
    assert max(taken.values()) > 20


def test_shows_every_way_a_booking_can_go(data: SeedData) -> None:
    paid = {row["booking_id"]: row for row in data.payments if row["status"] == "succeeded"}

    def describe(row: dict[str, Any]) -> tuple[str, str]:
        payment = paid.get(row["id"])
        if payment is None:
            return row["status"], "unpaid"
        share = payment["refunded_amount"] / payment["amount"]
        return row["status"], "kept" if share == 0 else "full" if share == 1 else "half"

    assert {describe(row) for row in data.bookings} == {
        ("requested", "kept"),
        ("confirmed", "kept"),
        ("declined", "full"),
        ("expired", "full"),
        ("expired", "unpaid"),
        ("cancelled_by_guest", "full"),
        ("cancelled_by_guest", "half"),
        ("cancelled_by_guest", "kept"),
        ("cancelled_by_host", "full"),
    }
    assert any(row["status"] == "failed" for row in data.payments)


def test_every_review_follows_a_finished_stay(data: SeedData) -> None:
    finished = {
        (row["listing_id"], row["guest_id"]): row["check_out"]
        for row in data.bookings
        if row["status"] == "confirmed" and row["check_out"] <= DAY
    }
    for review in data.reviews:
        assert finished[review["listing_id"], review["author_id"]] <= review["written_on"]


def test_the_newcomer_has_nothing_yet(data: SeedData) -> None:
    assert NEWCOMER not in {row["guest_id"] for row in data.bookings}


def test_nobody_reviews_their_own_home(data: SeedData) -> None:
    host_of = {row["id"]: row["host_id"] for row in data.listings}
    assert all(row["author_id"] != host_of[row["listing_id"]] for row in data.reviews)


def test_titles_are_unique_within_a_place(data: SeedData) -> None:
    titles = Counter((row["place_slug"], row["title"]) for row in data.listings)
    assert max(titles.values()) == 1


def test_the_public_point_is_near_but_never_exact(data: SeedData) -> None:
    for row in data.listings:
        for exact, public in (("lat", "public_lat"), ("lng", "public_lng")):
            assert 0.0009 < abs(row[exact] - row[public]) < 0.003


def test_showcase_homes_keep_their_order(data: SeedData) -> None:
    assert [row["title"] for row in data.listings[:5]] == [row["title"] for row in SHOWCASE]


@pytest.mark.parametrize(
    "settings",
    [
        {"environment": "production"},
        {"database_url": "postgresql+asyncpg://u:p@db.example.com/tarry"},
    ],
)
def test_refuses_anything_but_a_local_database(settings: dict[str, str]) -> None:
    with pytest.raises(SystemExit):
        require_local(Settings.model_validate(settings))
