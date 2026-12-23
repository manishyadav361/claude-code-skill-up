"""Prices a host sets for single nights."""

from collections import defaultdict
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import ColumnElement, case, delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.pricing.models import NightPrice
from app.modules.pricing.service import WEEKEND_NIGHTS, SpecialPrices


async def list_special(
    session: AsyncSession, listing_ids: set[UUID], start: date, end: date
) -> dict[UUID, SpecialPrices]:
    rows = await session.execute(
        select(NightPrice.listing_id, NightPrice.night, NightPrice.price).where(
            NightPrice.listing_id.in_(listing_ids),
            NightPrice.night >= start,
            NightPrice.night < end,
        )
    )
    found: dict[UUID, dict[date, int]] = defaultdict(dict)
    for listing_id, night, price in rows:
        found[listing_id][night] = price
    return dict(found)


async def set_special(
    session: AsyncSession, listing_id: UUID, start: date, end: date, price: int | None
) -> None:
    """Sets the price of each night, or goes back to the usual one."""
    if price is None:
        await session.execute(
            delete(NightPrice).where(
                NightPrice.listing_id == listing_id,
                NightPrice.night >= start,
                NightPrice.night < end,
            )
        )
        return
    nights = [start + timedelta(days=day) for day in range((end - start).days)]
    query = insert(NightPrice).values(
        [{"listing_id": listing_id, "night": night, "price": price} for night in nights]
    )
    await session.execute(
        query.on_conflict_do_update(
            index_elements=[NightPrice.listing_id, NightPrice.night],
            set_={"price": query.excluded.price},
        )
    )


def special_cost_sql(
    listing_id: ColumnElement[UUID],
    weekday: ColumnElement[int],
    weekend: ColumnElement[int],
    check_in: date,
    check_out: date,
) -> ColumnElement[int]:
    """How much single-night prices add to, or take off, the usual cost."""
    is_weekend = func.extract("isodow", NightPrice.night).in_([day + 1 for day in WEEKEND_NIGHTS])
    return (
        select(
            func.coalesce(
                func.sum(NightPrice.price - case((is_weekend, weekend), else_=weekday)), 0
            )
        )
        .where(
            NightPrice.listing_id == listing_id,
            NightPrice.night >= check_in,
            NightPrice.night < check_out,
        )
        .correlate_except(NightPrice)
        .scalar_subquery()
    )
