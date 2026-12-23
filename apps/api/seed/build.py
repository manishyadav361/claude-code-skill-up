"""Builds the sample data in memory. The same seed and day always give the same result."""

import random
from collections.abc import Iterator
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from uuid import UUID, uuid5

from sqlalchemy.dialects.postgresql import Range

from app.modules.pricing import NightlyRate, quote_stay, refund_for_guest, refund_terms
from seed import content
from seed.content import PlaceSeed

NAMESPACE = UUID("6f1b6a52-6a0e-4b7e-9d7e-0c9f3a1f2b11")
GUESTS, HOSTS, BOTH = 65, 25, 10
# People you can sign in as. Their trips are chosen by hand, so each shows something useful.
HOST, GUEST, HOST_AND_GUEST, NEWCOMER = "seed_001", "seed_002", "seed_004", "seed_005"

Row = dict[str, Any]


@dataclass
class SeedData:
    users: list[Row] = field(default_factory=list[Row])
    places: list[Row] = field(default_factory=list[Row])
    listings: list[Row] = field(default_factory=list[Row])
    photos: list[Row] = field(default_factory=list[Row])
    calendar: list[Row] = field(default_factory=list[Row])
    reviews: list[Row] = field(default_factory=list[Row])
    bookings: list[Row] = field(default_factory=list[Row])
    payments: list[Row] = field(default_factory=list[Row])


def stable_id(name: str) -> UUID:
    return uuid5(NAMESPACE, name)


def rupees(amount: int) -> int:
    return amount * 100


# The homes shown in the approved design, with the same prices.
SHOWCASE: list[Row] = [
    {
        "key": "lake-house", "place_slug": "kumarakom", "kind": "house",
        "title": "Lake house with a private deck",
        "description": "A timber house over the water at the edge of Vembanad Lake, ten minutes by "
        "road from Kumarakom jetty. The deck faces west, so evenings are the best part of the day. "
        "My parents live next door and can cook Kerala meals if you ask a day ahead.",
        "guests": 4, "bedrooms": 2, "beds": 3, "bathrooms": 2, "wifi_mbps": 48,
        "amenities": ["wifi", "waterfront", "air_conditioning", "parking", "kitchen", "meals",
                      "desk"],
        "address": "Jetty Road, Kumarakom 686563",
        "entry_notes": "Door code 4071, on the keypad left of the door",
        "wifi_notes": "Lakehouse_5G, password deck-heron-19",
        "prices": (5775, 6900, 1200), "free_cancellation_days": 7, "point": (9.607, 76.4313),
        "photos": ["lake-house", "bedroom-lake", "living-room", "kitchen", "living-room-above"],
    },
    {
        "key": "palm-villa", "place_slug": "muhamma", "kind": "villa",
        "title": "Villa in the palms",
        "description": "A white villa on a still lagoon, with a shared jetty and tall palms all "
        "around. The dining table seats eight and doubles as a good place to work.",
        "guests": 4, "bedrooms": 2, "beds": 2, "bathrooms": 2, "wifi_mbps": 31,
        "amenities": ["wifi", "waterfront", "air_conditioning", "parking", "kitchen"],
        "prices": (5600, 6400, 1000), "free_cancellation_days": 7, "point": (9.602, 76.356),
        "photos": ["lagoon-villa", "bedroom-balcony", "living-room-above", "kitchen"],
    },
    {
        "key": "canal-house", "place_slug": "kainakary", "kind": "house",
        "title": "Family home on the canal",
        "description": "Our small yellow house sits right on the canal. The canoe is yours to "
        "borrow, and the ferry to Alappuzha stops two minutes away.",
        "guests": 2, "bedrooms": 1, "beds": 1, "bathrooms": 1, "wifi_mbps": 12,
        "amenities": ["wifi", "waterfront", "meals"],
        "prices": (2800, 3300, 500), "free_cancellation_days": None, "point": (9.482, 76.392),
        "photos": ["canal-house", "bedroom-lake", "kitchen"],
    },
    {
        "key": "houseboat", "place_slug": "alappuzha", "kind": "houseboat",
        "title": "Private houseboat with a cook",
        "description": "A one-family houseboat with a captain and a cook on board. We moor for the "
        "night on a quiet stretch, away from the main channel.",
        "guests": 4, "bedrooms": 2, "beds": 2, "bathrooms": 2, "wifi_mbps": None,
        "amenities": ["waterfront", "air_conditioning", "meals"],
        "prices": (9500, 9500, 0), "free_cancellation_days": 14, "point": (9.512, 76.352),
        "photos": ["houseboat", "bedroom-balcony"],
    },
    {
        "key": "palm-cottage", "place_slug": "mararikulam", "kind": "cottage",
        "title": "Garden cottage by the beach",
        "description": "A cottage in a coconut garden, 200 metres from the sand. Fishing boats "
        "come in just after sunrise and will sell you breakfast.",
        "guests": 3, "bedrooms": 1, "beds": 2, "bathrooms": 1, "wifi_mbps": 22,
        "amenities": ["wifi", "parking", "pets", "kitchen"],
        "prices": (3400, 4100, 400), "free_cancellation_days": 5, "point": (9.598, 76.305),
        "photos": ["palm-cottages", "attic-bedroom", "kitchen"],
    },
]  # fmt: skip
# Two homes that exist to break layouts and calendars.
LONG_TITLE = (
    "Three-storey family house with a rooftop terrace, a walled orchard and separate rooms for "
    "grandparents near the old market"
)


def build(today: date, seed: int = 20261223) -> SeedData:
    # Sample data only, so a predictable generator is the point.
    rng = random.Random(seed)  # noqa: S311
    data = SeedData()
    guests, hosts = _add_users(data, rng, today)
    data.places = [
        {"slug": p.slug, "name": p.name, "region": p.region, "lat": p.lat, "lng": p.lng}
        for p in content.PLACES
    ]
    _add_listings(data, rng, today, hosts)
    others = [guest for guest in guests if guest not in {GUEST, HOST_AND_GUEST}]
    _add_bookings(data, rng, today, others)
    _add_reviews(data, rng, today, others)
    return data


def _add_users(data: SeedData, rng: random.Random, today: date) -> tuple[list[str], list[str]]:
    names = [
        "Anu Thomas",
        "Asha Rao",
        "Maximiliana Venkatanarasimharajuvaripeta-Fernandes",
        "Meera Nair",
        "Kabir Sen",
    ]
    pool = [f"{first} {last}" for first in content.FIRST_NAMES for last in content.LAST_NAMES]
    names += rng.sample([name for name in pool if name not in names], 100 - len(names))
    roles = ["host", "guest", "host", "both", "guest"]
    rest = ["guest"] * (GUESTS - 2) + ["host"] * (HOSTS - 2) + ["both"] * (BOTH - 1)
    rng.shuffle(rest)
    guests: list[str] = []
    hosts: list[str] = []
    for number, (name, role) in enumerate(zip(names, roles + rest, strict=True), start=1):
        user_id = f"seed_{number:03}"
        joined = today - timedelta(days=rng.randint(600, 1500))
        data.users.append(
            {
                "id": user_id,
                "name": name,
                "about": "" if role == "guest" else rng.choice(content.HOST_NOTES),
                "created_at": datetime.combine(joined, time(9), UTC),
            }
        )
        if role != "host":
            guests.append(user_id)
        if role != "guest":
            hosts.append(user_id)
    # The newcomer and the last host have only just joined and have nothing yet.
    just_joined = datetime.combine(today - timedelta(days=1), time(9), UTC)
    guests.remove(NEWCOMER)
    for user_id in (NEWCOMER, hosts.pop()):
        next(user for user in data.users if user["id"] == user_id)["created_at"] = just_joined
    return guests, hosts


def _add_listings(data: SeedData, rng: random.Random, today: date, hosts: list[str]) -> None:
    for showcase in SHOWCASE:
        _add_listing(data, rng, today, hosts[0], dict(showcase))
    for place in content.PLACES:
        made = sum(row["place_slug"] == place.slug for row in data.listings)
        titles = _titles(place, rng)
        for number in range(made, place.homes):
            home = _random_home(place, rng, *next(titles))
            home["key"] = f"{place.slug}-{number}"
            _add_listing(data, rng, today, rng.choice(hosts[1:]), home)
    data.listings[-1]["title"] = LONG_TITLE
    # Every host who is not brand new has at least one home.
    without = [host for host in hosts if all(row["host_id"] != host for row in data.listings)]
    spare = data.listings[len(SHOWCASE) :]
    for host, listing in zip(without, spare, strict=False):
        listing["host_id"] = host


def _titles(place: PlaceSeed, rng: random.Random) -> Iterator[tuple[str, str]]:
    kinds = ["house", "cottage", "villa", "apartment", "room"]
    if place.setting == "water":
        kinds.append("houseboat")
    pairs = [(kind, end) for kind in kinds for end in content.TITLE_ENDINGS[place.setting]]
    # A boat has no road, courtyard or garden.
    pairs = [
        (kind, end)
        for kind, end in pairs
        if kind != "houseboat" or end in {"behind the jetty", "facing the sunset"}
    ]
    if place.setting == "water":
        pairs += [("houseboat", end) for end in ("with an upper deck", "for a slow weekend")]
    rng.shuffle(pairs)
    return iter([(kind, f"{content.KIND_WORDS[kind]} {end}") for kind, end in pairs])


def _random_home(place: PlaceSeed, rng: random.Random, kind: str, title: str) -> Row:
    bedrooms = 1 if kind == "room" else rng.choice([1, 1, 2, 2, 3, 4])
    guests = min(bedrooms * 2 + rng.randint(0, 2), 16)
    base = {"room": 1400, "apartment": 2200, "cottage": 2800, "house": 3200}.get(kind, 5200)
    weekday = round(base * (0.75 + 0.3 * bedrooms) * rng.uniform(0.85, 1.35), -2)
    weekend = round(weekday * rng.choice([1.0, 1.1, 1.15, 1.2, 1.3]), -2)

    odds = {"wifi": 0.85, "parking": 0.6, "kitchen": 0.7, "meals": 0.5, "pets": 0.3, "desk": 0.35}
    odds["air_conditioning"] = 0.05 if place.setting == "hills" else 0.7
    amenities = [name for name, chance in odds.items() if rng.random() < chance]
    if kind == "houseboat":
        amenities = [name for name in amenities if name not in {"parking", "desk"}]
    if kind == "houseboat" or "canal" in title or "lake" in title or "boathouse" in title:
        amenities.append("waterfront")

    covers = {"houseboat": ["houseboat"], "room": content.ROOM_COVERS}.get(
        kind, content.COVERS[place.setting]
    )
    cover = rng.choice(covers)
    inside = rng.sample([name for name in content.INTERIORS if name != cover], rng.randint(2, 5))
    if "kitchen" not in amenities:
        inside = [name for name in inside if name != "kitchen"]
    south, north, west, east = place.spread
    return {
        "place_slug": place.slug,
        "kind": kind,
        "title": title,
        "description": " ".join(
            rng.choice(part)
            for part in (content.OPENINGS[place.setting], content.MIDDLES, content.CLOSINGS)
        ),
        "guests": guests,
        "bedrooms": bedrooms,
        "beds": bedrooms + rng.randint(0, 1),
        "bathrooms": max(1, bedrooms - rng.randint(0, 1)),
        "wifi_mbps": rng.randint(8, 120) if "wifi" in amenities else None,
        "amenities": amenities,
        "prices": (int(weekday), int(weekend), rng.choice([0, 300, 500, 800, 1200])),
        "free_cancellation_days": rng.choice([None, 1, 5, 7, 14]),
        "point": (
            place.lat + rng.uniform(-south, north),
            place.lng + rng.uniform(-west, east),
        ),
        "photos": [cover, *inside],
    }


def _add_listing(data: SeedData, rng: random.Random, today: date, host_id: str, home: Row) -> None:
    listing_id = stable_id(home.pop("key"))
    is_showcase = len(data.listings) < len(SHOWCASE)
    weekday, weekend, cleaning = home.pop("prices")
    lat, lng = home.pop("point")
    photos: list[str] = home.pop("photos")
    place = next(row for row in data.places if row["slug"] == home["place_slug"])
    data.listings.append(
        {
            "address": f"{rng.randint(1, 240)} {rng.choice(content.ROADS)}, {place['name']}",
            "entry_notes": rng.choice(content.ENTRY_NOTES),
            "wifi_notes": f"Guest_{rng.randint(10, 99)}, password {rng.choice(content.WIFI_WORDS)}"
            f"-{rng.randint(100, 999)}"
            if home["wifi_mbps"]
            else "",
            "books_instantly": is_showcase or rng.random() < 0.8,
        }
        | home
        | {
            "id": listing_id,
            "host_id": host_id,
            "status": "listed",
            "weekday_price": rupees(weekday),
            "weekend_price": rupees(weekend),
            "cleaning_fee": rupees(cleaning),
            "lat": lat,
            "lng": lng,
            # Moved 150 to 400 metres in a random direction.
            "public_lat": lat + rng.choice([-1, 1]) * rng.uniform(0.0010, 0.0025),
            "public_lng": lng + rng.choice([-1, 1]) * rng.uniform(0.0010, 0.0025),
            "rating": 0,
            "review_count": 0,
            "created_at": datetime.combine(
                today - timedelta(days=rng.randint(30, 580)), time(9), UTC
            ),
        }
    )
    data.photos += [
        {
            "listing_id": listing_id,
            "position": position,
            "url": f"/samples/{name}.jpg",
            "alt": content.PHOTO_ALTS[name],
        }
        for position, name in enumerate(photos)
    ]


def _rate(listing: Row) -> NightlyRate:
    return NightlyRate(listing["weekday_price"], listing["weekend_price"], listing["cleaning_fee"])


def _add_booking(
    data: SeedData,
    rng: random.Random,
    today: date,
    listing: Row,
    guest: str,
    start: int,
    nights: int,
    status: str = "confirmed",
    *,
    is_paid: bool = True,
    failed_attempts: int = 0,
    cancelled_before: int | None = None,
) -> None:
    """Follows the same pricing and refund rules as the app."""
    check_in = today + timedelta(days=start)
    check_out = check_in + timedelta(days=nights)
    key = f"{listing['id']}-{guest}-{check_in}-{status}"
    quote = quote_stay(_rate(listing), check_in, check_out)
    total = quote.total.minor
    is_live = status in {"requested", "confirmed"}
    if is_live:
        data.calendar.append(
            _calendar_row(
                listing, check_in, check_out, "booking" if status == "confirmed" else "hold", today
            )
        )
    booked_on = min(check_in - timedelta(days=rng.randint(12, 60)), today - timedelta(days=1))
    if status == "requested":
        booked_on = today
    data.bookings.append(
        {
            "id": stable_id(f"booking-{key}"),
            "listing_id": listing["id"],
            "guest_id": guest,
            "calendar_entry_id": data.calendar[-1]["id"] if is_live else None,
            "status": status,
            "expires_at": data.calendar[-1]["expires_at"] if is_live else None,
            "check_in": check_in,
            "check_out": check_out,
            "guests": rng.randint(1, listing["guests"]),
            "stay_amount": quote.stay_minor,
            "cleaning_amount": quote.cleaning_minor,
            "tax_amount": quote.tax_minor,
            "total_amount": total,
            "free_cancellation_days": listing["free_cancellation_days"],
            "contact_name": next(u["name"] for u in data.users if u["id"] == guest),
            "contact_phone": "+91 00000 00000",
            "message": rng.choice(content.ARRIVAL_MESSAGES),
            "created_at": datetime.combine(booked_on, time(9), UTC),
        }
    )
    refunded = 0
    if status in {"declined", "expired", "cancelled_by_host"}:
        refunded = total
    elif cancelled_before is not None:
        terms = refund_terms(check_in, listing["free_cancellation_days"])
        refunded = refund_for_guest(total, terms, check_in - timedelta(days=cancelled_before))
    results = ["failed"] * failed_attempts + ["succeeded"] * is_paid
    for attempt, result in enumerate(results):
        payment_id = stable_id(f"payment-{key}-{attempt}")
        data.payments.append(
            {
                "id": payment_id,
                "booking_id": data.bookings[-1]["id"],
                "provider": "test",
                "provider_ref": f"test_{payment_id}",
                "method": rng.choice(["upi", "upi", "card"]),
                "amount": total,
                "refunded_amount": refunded if result == "succeeded" else 0,
                "status": result,
                "created_at": data.bookings[-1]["created_at"],
            }
        )


def _calendar_row(listing: Row, first: date, last: date, kind: str, today: date) -> Row:
    # A sample request waits until the end of tomorrow.
    ends = datetime.combine(today + timedelta(days=1), time(18), UTC)
    return {
        "id": stable_id(f"{listing['id']}-{first}"),
        "listing_id": listing["id"],
        "kind": kind,
        "stay": Range(first, last),
        "expires_at": ends if kind == "hold" else None,
    }


def _add_bookings(data: SeedData, rng: random.Random, today: date, others: list[str]) -> None:
    lake, villa, canal, houseboat, cottage = data.listings[: len(SHOWCASE)]
    regular = data.listings[len(SHOWCASE) :]
    always_full, back_to_back, on_request, half_back = regular[:4]
    on_request["books_instantly"], on_request["host_id"] = False, HOST_AND_GUEST
    half_back["free_cancellation_days"] = 14

    def book(listing: Row, guest: str, start: int, nights: int, *args: Any, **more: Any) -> None:
        _add_booking(data, rng, today, listing, guest, start, nights, *args, **more)

    def stranger(listing: Row) -> str:
        return rng.choice([guest for guest in others if guest != listing["host_id"]])

    # The guest you can sign in as has a trip of every kind.
    book(lake, GUEST, -2, 6)
    book(villa, GUEST, 40, 4, failed_attempts=1)
    book(on_request, GUEST, 25, 3, "requested")
    book(cottage, GUEST, -60, 3)
    book(houseboat, GUEST, -200, 2)
    book(half_back, GUEST, 18, 5, "cancelled_by_guest", cancelled_before=5)
    book(on_request, GUEST, 70, 2, "declined")
    book(canal, GUEST, 55, 3, "cancelled_by_host")
    # The person who hosts and travels.
    book(canal, HOST_AND_GUEST, 30, 2)
    book(villa, HOST_AND_GUEST, -90, 4)
    # Everything else that can happen.
    book(on_request, others[0], 33, 2, "requested")
    book(on_request, others[1], 45, 2, "expired")
    book(lake, others[2], 90, 2, "expired", is_paid=False)
    book(lake, others[3], 95, 2, "expired", is_paid=False, failed_attempts=2)
    book(half_back, others[4], 60, 3, "cancelled_by_guest", cancelled_before=20)
    book(half_back, others[5], 75, 3, "cancelled_by_guest", cancelled_before=1)

    # Familiar homes stay mostly open, so there is always something to book.
    for number, showcase in enumerate(data.listings[: len(SHOWCASE)]):
        book(showcase, stranger(showcase), 6 + number, 3)
    data.calendar.append(
        _calendar_row(always_full, today, today + timedelta(days=400), "block", today)
    )
    # One guest leaves the morning the next arrives.
    for start in (2, 5, 9, 12):
        book(back_to_back, stranger(back_to_back), start, 3 if start != 5 else 4)
    for listing in regular[2:]:
        chosen = [row["stay"] for row in data.calendar if row["listing_id"] == listing["id"]]
        day = rng.randint(0, 14)
        gap = rng.choice([4, 10, 25, 60])
        while day < 330:
            nights = rng.choice([1, 2, 2, 3, 3, 4, 5, 7, 14])
            first = today + timedelta(days=day)
            last = first + timedelta(days=nights)
            is_free = not any(stay.lower < last and first < stay.upper for stay in chosen)
            if is_free and rng.random() < 0.15:
                data.calendar.append(_calendar_row(listing, first, last, "block", today))
            elif is_free:
                book(listing, stranger(listing), day, nights)
            day += nights + rng.randint(0, gap)


def _clashes(data: SeedData, listing: Row, today: date, start: int, nights: int) -> bool:
    first = today - timedelta(days=start)
    last = first + timedelta(days=nights)
    return any(
        row["listing_id"] == listing["id"] and row["check_in"] < last and first < row["check_out"]
        for row in data.bookings[:20]
    )


def _add_reviews(data: SeedData, rng: random.Random, today: date, guests: list[str]) -> None:
    for index, listing in enumerate(data.listings):
        is_showcase = index < len(SHOWCASE)
        # Roughly one home in eight is new and has none.
        count = rng.randint(24, len(guests)) if is_showcase else max(0, rng.randint(-2, 14))
        quality = 0.92 if is_showcase else rng.uniform(0.45, 0.95)
        others = [guest for guest in guests if guest != listing["host_id"]]
        authors = rng.sample(others, min(count, len(others)))
        ratings: list[int] = []
        # Each review follows a finished stay. Stays run backwards from last week without touching.
        ended = rng.randint(4, 12)
        # Working through the phrases in turn keeps neighbouring reviews from sounding alike.
        turn = rng.randrange(60)
        for position, author in enumerate(authors, turn):
            roll = rng.random()
            rating = 5 if roll < quality else 4 if roll < quality + 0.25 else rng.choice([2, 3, 3])
            ratings.append(rating)

            def score(around: int = rating) -> int:
                return max(1, min(5, around + rng.choice([-1, *[0] * 12, 1])))

            nights = rng.randint(1, 3)
            while _clashes(data, listing, today, ended + nights, nights):
                ended += 1
            _add_booking(data, rng, today, listing, author, -ended - nights, nights)
            written_on = today - timedelta(days=ended - 1)
            ended += nights + rng.randint(0, max(1, 2 * (540 // len(authors) - 3)))

            openings = content.REVIEW_OPENINGS[rating]
            details = content.REVIEW_DETAILS[rating]
            data.reviews.append(
                {
                    "id": stable_id(f"review-{listing['id']}-{author}"),
                    "listing_id": listing["id"],
                    "author_id": author,
                    "written_on": written_on,
                    "body": f"{openings[position % len(openings)]} "
                    f"{details[position % len(details)]}",
                    "rating": rating,
                    "cleanliness": score(),
                    "accuracy": score(),
                    "location": score(),
                    "value": score(),
                }
            )
        if ratings:
            listing["rating"] = round(sum(ratings) / len(ratings), 2)
            listing["review_count"] = len(ratings)
            opened = datetime.combine(today - timedelta(days=ended + 30), time(9), UTC)
            listing["created_at"] = min(listing["created_at"], opened)
