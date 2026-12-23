"""Daily tidy-up: `python -m app.jobs`. Ends holds and requests nobody has looked at since."""

import asyncio

from app.core.db import engine, session_factory
from app.modules.bookings.service import end_overdue


async def main() -> None:
    async with session_factory() as session:
        count = await end_overdue(session)
    await engine.dispose()
    print(f"Ended {count} overdue bookings")


if __name__ == "__main__":
    asyncio.run(main())
