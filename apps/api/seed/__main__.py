"""Load the sample data into a local database.

`python -m seed` adds it to an empty database. `python -m seed --reset` first empties the tables
this service owns. Sign-in accounts are never touched.
"""

import asyncio
import sys

from sqlalchemy import func, insert, select, text
from sqlalchemy.ext.asyncio import AsyncConnection

from app.core.config import Settings, get_settings
from app.core.dates import today
from app.core.db import build_engine
from app.tables import (
    Booking,
    CalendarEntry,
    Listing,
    ListingPhoto,
    Payment,
    Place,
    Review,
    User,
)
from seed.build import build

LOCAL_HOSTS = {"localhost", "127.0.0.1"}


def require_local(settings: Settings) -> None:
    hosts = {host["host"] for host in settings.database_url.hosts()}
    if settings.environment not in {"local", "test"} or not hosts <= LOCAL_HOSTS:
        raise SystemExit("Sample data can only be loaded into a database on this computer.")


async def load(connection: AsyncConnection) -> dict[str, int]:
    data = build(today())
    tables = (
        (User, data.users),
        (Place, data.places),
        (Listing, data.listings),
        (ListingPhoto, data.photos),
        (CalendarEntry, data.calendar),
        (Review, data.reviews),
        (Booking, data.bookings),
        (Payment, data.payments),
    )
    for table, rows in tables:
        await connection.execute(insert(table), rows)
    return {table.__tablename__: len(rows) for table, rows in tables}


async def main(reset: bool) -> None:
    settings = get_settings()
    require_local(settings)
    engine = build_engine(str(settings.database_url))
    try:
        async with engine.begin() as connection:
            if reset:
                await connection.execute(
                    text(
                        "truncate payment_events, payments, bookings, reviews, calendar_entries, "
                        "listing_photos, night_prices, listings, places, users"
                    )
                )
            elif await connection.scalar(select(func.count()).select_from(User)):
                print("There is already data here. Use `pnpm db:reset` to start again.")
                return
            counts = await load(connection)
    finally:
        await engine.dispose()
    print("Loaded " + ", ".join(f"{count} {name}" for name, count in counts.items()))


if __name__ == "__main__":
    asyncio.run(main(reset="--reset" in sys.argv[1:]))
