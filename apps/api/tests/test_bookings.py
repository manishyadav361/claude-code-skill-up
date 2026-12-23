import asyncio
from collections.abc import Callable, Iterator
from datetime import date, timedelta
from typing import Any
from uuid import uuid4

import httpx
import pytest
from fastapi import FastAPI
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.auth import Principal, get_principal
from app.core.dates import now, today
from app.core.db import build_engine
from app.core.errors import AppError
from app.modules.availability import CalendarEntry
from app.modules.bookings import Booking, service
from app.modules.bookings.schemas import NewBooking
from app.modules.listings import Listing
from app.modules.payments import Payment, PaymentEvent, ProviderEvent
from seed.build import GUEST, HOST, stable_id
from tests.test_homes import next_friday, stay_from

pytestmark = [pytest.mark.integration, pytest.mark.usefixtures("seeded_app")]

LAKE_HOUSE = stable_id("lake-house")
CONTACT = {"method": "upi", "contact_name": "Test Guest", "contact_phone": "+91 00000 00000"}
Act = Callable[[str], None]


@pytest.fixture
def act_as(app: FastAPI) -> Iterator[Act]:
    def switch(user_id: str) -> None:
        app.dependency_overrides[get_principal] = lambda: Principal(id=user_id, name="Test")

    switch("new-guest")
    yield switch


async def post(client: httpx.AsyncClient, path: str, body: Any = None) -> httpx.Response:
    return await client.post(f"/v1/bookings{path}", json=body)


async def hold(client: httpx.AsyncClient, start: date | None = None, nights: int = 6) -> Any:
    stay = stay_from(start or next_friday(), nights)
    response = await post(client, "", {"home_id": str(LAKE_HOUSE), "guests": 2, **stay})
    assert response.status_code == 201, response.text
    return response.json()


async def hold_and_pay(client: httpx.AsyncClient, start: date | None = None) -> Any:
    trip = await hold(client, start)
    response = await post(client, f"/{trip['id']}/pay", CONTACT)
    assert response.status_code == 200, response.text
    return response.json()


def problem(response: httpx.Response) -> tuple[int, str]:
    return response.status_code, response.json()["code"]


async def ask_first(session: AsyncSession) -> None:
    await session.execute(
        update(Listing).where(Listing.id == LAKE_HOUSE).values(books_instantly=False)
    )


async def run_out(session: AsyncSession, booking_id: str) -> None:
    past = now() - timedelta(minutes=1)
    booking = await session.get_one(Booking, booking_id)
    booking.expires_at = past
    entry = await session.get_one(CalendarEntry, booking.calendar_entry_id)
    entry.expires_at = past
    await session.flush()


@pytest.mark.usefixtures("act_as")
class TestBooking:
    async def test_paying_turns_a_hold_into_a_trip(self, client: httpx.AsyncClient) -> None:
        held = await hold(client)
        assert (held["stage"], held["total"]["text"]) == ("held", "₹40,005")
        assert held["arrival"] is None
        trip = (await post(client, f"/{held['id']}/pay", CONTACT)).json()
        assert (trip["stage"], trip["payment"]["paid"]["text"]) == ("upcoming", "₹40,005")
        assert trip["arrival"]["address"] == "Jetty Road, Kumarakom 686563"

    async def test_pressing_reserve_twice_keeps_one_hold(self, client: httpx.AsyncClient) -> None:
        assert (await hold(client))["id"] == (await hold(client))["id"]

    async def test_changing_dates_lets_go_of_the_first_ones(
        self, client: httpx.AsyncClient
    ) -> None:
        first = await hold(client, nights=6)
        second = await hold(client, nights=3)
        assert first["id"] != second["id"]
        assert (await client.get(f"/v1/bookings/{first['id']}")).json()["stage"] == "expired"

    async def test_paying_twice_charges_once(
        self, client: httpx.AsyncClient, session: AsyncSession
    ) -> None:
        trip = await hold_and_pay(client)
        again = await post(client, f"/{trip['id']}/pay", CONTACT)
        assert again.status_code == 200
        count = select(func.count()).where(Payment.booking_id == trip["id"])
        assert await session.scalar(count) == 1

    async def test_a_declined_payment_can_be_tried_again(self, client: httpx.AsyncClient) -> None:
        held = await hold(client)
        declined = await post(client, f"/{held['id']}/pay", CONTACT | {"test_outcome": "failed"})
        assert problem(declined) == (402, "payment_declined")
        assert (await post(client, f"/{held['id']}/pay", CONTACT)).json()["stage"] == "upcoming"

    async def test_a_hold_that_ran_out_cannot_be_paid(
        self, client: httpx.AsyncClient, session: AsyncSession
    ) -> None:
        held = await hold(client)
        await run_out(session, held["id"])
        late = await post(client, f"/{held['id']}/pay", CONTACT)
        assert problem(late) == (409, "hold_ended")
        trips = (await client.get("/v1/bookings")).json()
        assert trips == [], "a hold nobody paid for was never a trip"

    async def test_holds_stop_others_until_they_run_out(
        self, client: httpx.AsyncClient, session: AsyncSession, act_as: Act
    ) -> None:
        held = await hold(client)
        act_as("someone-else")
        stay = stay_from(next_friday(), 2)
        body = {"home_id": str(LAKE_HOUSE), "guests": 2, **stay}
        assert problem(await post(client, "", body)) == (409, "dates_taken")
        await run_out(session, held["id"])
        assert (await post(client, "", body)).status_code == 201

    async def test_a_host_cannot_book_their_own_home(
        self, client: httpx.AsyncClient, act_as: Act
    ) -> None:
        act_as(HOST)
        body = {"home_id": str(LAKE_HOUSE), "guests": 2, **stay_from(next_friday(), 2)}
        assert problem(await post(client, "", body)) == (409, "own_home")


@pytest.mark.usefixtures("act_as")
class TestPrivacy:
    async def test_nobody_else_can_see_or_change_a_trip(
        self, client: httpx.AsyncClient, act_as: Act
    ) -> None:
        trip = await hold_and_pay(client)
        act_as("someone-else")
        path = f"/{trip['id']}"
        answers = [
            await client.get(f"/v1/bookings{path}"),
            await post(client, f"{path}/pay", CONTACT),
            await post(client, f"{path}/cancel", {"expected_refund_minor": 0}),
            await post(client, f"{path}/accept"),
            await post(client, f"{path}/decline"),
        ]
        assert {problem(answer) for answer in answers} == {(404, "booking_not_found")}
        assert (await client.get("/v1/bookings")).json() == []

    async def test_arrival_details_go_away_with_the_booking(
        self, client: httpx.AsyncClient
    ) -> None:
        trip = await hold_and_pay(client)
        refund = trip["cancellation"]["refund"]["minor"]
        cancelled = await post(client, f"/{trip['id']}/cancel", {"expected_refund_minor": refund})
        assert cancelled.json()["arrival"] is None


async def test_signing_in_is_required(client: httpx.AsyncClient) -> None:
    assert problem(await client.get("/v1/bookings")) == (401, "unauthenticated")


@pytest.mark.usefixtures("act_as")
class TestCancelling:
    async def test_early_enough_gives_everything_back_and_frees_the_nights(
        self, client: httpx.AsyncClient
    ) -> None:
        trip = await hold_and_pay(client)
        body = {"expected_refund_minor": trip["total"]["minor"]}
        cancelled = (await post(client, f"/{trip['id']}/cancel", body)).json()
        assert cancelled["stage"] == "cancelled_by_guest"
        assert cancelled["payment"]["refunded"]["text"] == "₹40,005"
        assert (await hold(client))["stage"] == "held"

    async def test_later_gives_half_back(self, client: httpx.AsyncClient) -> None:
        # Four days ahead is past the free week but still two days clear.
        held = await hold(client, today() + timedelta(days=4), nights=2)
        trip = (await post(client, f"/{held['id']}/pay", CONTACT)).json()
        refund = trip["cancellation"]["refund"]["minor"]
        assert 0 <= refund * 2 - trip["total"]["minor"] <= 100
        body = {"expected_refund_minor": refund}
        cancelled = (await post(client, f"/{trip['id']}/cancel", body)).json()
        assert cancelled["payment"]["refunded"]["minor"] == refund

    async def test_stops_if_the_refund_is_not_what_was_shown(
        self, client: httpx.AsyncClient
    ) -> None:
        trip = await hold_and_pay(client)
        answer = await post(client, f"/{trip['id']}/cancel", {"expected_refund_minor": 1})
        assert problem(answer) == (409, "refund_changed")

    async def test_a_stay_that_has_begun_cannot_be_cancelled(
        self, client: httpx.AsyncClient, act_as: Act
    ) -> None:
        act_as(GUEST)
        trips = (await client.get("/v1/bookings")).json()
        staying = next(trip for trip in trips if trip["stage"] == "staying")
        detail = (await client.get(f"/v1/bookings/{staying['id']}")).json()
        assert detail["cancellation"] is None
        assert detail["arrival"]["wifi_notes"]
        answer = await post(client, f"/{staying['id']}/cancel", {"expected_refund_minor": 0})
        assert problem(answer) == (409, "cannot_cancel")


@pytest.mark.usefixtures("act_as")
class TestRequests:
    async def test_the_host_accepts(
        self, client: httpx.AsyncClient, session: AsyncSession, act_as: Act
    ) -> None:
        await ask_first(session)
        trip = await hold_and_pay(client)
        assert (trip["stage"], trip["arrival"]) == ("requested", None)
        act_as(HOST)
        assert (await post(client, f"/{trip['id']}/accept")).status_code == 204
        assert problem(await post(client, f"/{trip['id']}/decline")) == (409, "not_waiting")
        act_as("new-guest")
        seen = (await client.get(f"/v1/bookings/{trip['id']}")).json()
        assert seen["stage"] == "upcoming"

    @pytest.mark.parametrize("ending", ["declined", "expired"])
    async def test_no_from_the_host_or_no_answer_refunds_everything(
        self, client: httpx.AsyncClient, session: AsyncSession, act_as: Act, ending: str
    ) -> None:
        await ask_first(session)
        trip = await hold_and_pay(client)
        if ending == "declined":
            act_as(HOST)
            await post(client, f"/{trip['id']}/decline")
            act_as("new-guest")
        else:
            await run_out(session, trip["id"])
        listed = (await client.get("/v1/bookings")).json()
        assert [item["stage"] for item in listed] == [ending]
        seen = (await client.get(f"/v1/bookings/{trip['id']}")).json()
        assert seen["payment"]["refunded"] == seen["payment"]["paid"]


async def _pending(session: AsyncSession, booking_id: str) -> ProviderEvent:
    """A payment the provider has taken but not told us about yet."""
    booking = await session.get_one(Booking, booking_id)
    ref = f"slow_{uuid4()}"
    session.add(
        Payment(
            booking_id=booking.id,
            provider="test",
            provider_ref=ref,
            method="card",
            amount=booking.total_amount,
            status="pending",
        )
    )
    await session.flush()
    return ProviderEvent(id=f"event_{ref}", provider="test", ref=ref, outcome="succeeded")


@pytest.mark.usefixtures("act_as")
class TestLatePayments:
    async def test_the_same_event_twice_changes_nothing(
        self, client: httpx.AsyncClient, session: AsyncSession
    ) -> None:
        held = await hold(client)
        event = await _pending(session, held["id"])
        await service.receive_payment(session, event)
        first = (await client.get(f"/v1/bookings/{held['id']}")).json()
        await service.receive_payment(session, event)
        assert (await client.get(f"/v1/bookings/{held['id']}")).json() == first
        assert first["stage"] == "upcoming"
        handled = select(func.count()).where(PaymentEvent.id == event.id)
        assert await session.scalar(handled) == 1

    async def test_takes_the_nights_back_if_they_are_still_free(
        self, client: httpx.AsyncClient, session: AsyncSession
    ) -> None:
        held = await hold(client)
        event = await _pending(session, held["id"])
        await run_out(session, held["id"])
        await client.get("/v1/bookings")
        await service.receive_payment(session, event)
        seen = (await client.get(f"/v1/bookings/{held['id']}")).json()
        assert (seen["stage"], seen["payment"]["refunded"]) == ("upcoming", None)

    async def test_refunds_if_someone_else_has_them(
        self, client: httpx.AsyncClient, session: AsyncSession, act_as: Act
    ) -> None:
        held = await hold(client)
        event = await _pending(session, held["id"])
        await run_out(session, held["id"])
        act_as("someone-else")
        winner = await hold_and_pay(client)
        await service.receive_payment(session, event)
        assert (await client.get(f"/v1/bookings/{winner['id']}")).json()["stage"] == "upcoming"
        act_as("new-guest")
        seen = (await client.get(f"/v1/bookings/{held['id']}")).json()
        assert seen["stage"] == "expired"
        assert seen["payment"]["refunded"] == seen["payment"]["paid"]


async def test_fifty_people_reserving_at_once_makes_one_booking(database_url: str) -> None:
    engine = build_engine(database_url)
    sessions = async_sessionmaker(engine, expire_on_commit=False)
    start = next_friday(200)
    new = NewBooking(
        home_id=LAKE_HOUSE, check_in=start, check_out=start + timedelta(days=2), guests=2
    )

    async def try_to_hold(number: int) -> str:
        async with sessions() as session:
            try:
                await service.hold(session, Principal(id=f"racer-{number}", name="Racer"), new)
            except AppError as error:
                return error.body.code
            return "held"

    results = await asyncio.gather(*(try_to_hold(number) for number in range(50)))
    await engine.dispose()
    assert sorted(results) == ["dates_taken"] * 49 + ["held"]
