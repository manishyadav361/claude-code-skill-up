from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, timedelta

from pydantic import BaseModel, Field
from sqlalchemy import ColumnElement

from app.core.money import Money

TAX_PERCENT = 5
WEEKEND_NIGHTS = frozenset({4, 5})  # Friday and Saturday
SpecialPrices = Mapping[date, int]


@dataclass(frozen=True)
class NightlyRate:
    """A home's prices in paise."""

    weekday: int
    weekend: int
    cleaning: int

    def on(self, night: date) -> int:
        return self.weekend if night.weekday() in WEEKEND_NIGHTS else self.weekday


class PriceLine(BaseModel):
    label: str
    amount: Money


class StayQuote(BaseModel):
    nights: int
    lines: list[PriceLine]
    total: Money
    # Kept with a booking, and left out of responses because `lines` already shows them.
    stay_minor: int = Field(exclude=True)
    cleaning_minor: int = Field(exclude=True)
    tax_minor: int = Field(exclude=True)


def _count_nights(check_in: date, check_out: date) -> tuple[int, int]:
    nights = (check_out - check_in).days
    weekend = sum(
        (check_in + timedelta(days=day)).weekday() in WEEKEND_NIGHTS for day in range(nights)
    )
    return nights - weekend, weekend


def price_lines(nights: int, stay: int, cleaning: int, tax: int) -> list[PriceLine]:
    amounts = [
        (f"{nights} {'night' if nights == 1 else 'nights'}", stay),
        ("Cleaning", cleaning),
        (f"Taxes ({TAX_PERCENT}%)", tax),
    ]
    return [PriceLine(label=k, amount=Money.of(v)) for k, v in amounts if v or k != "Cleaning"]


def quote_stay(
    rate: NightlyRate, check_in: date, check_out: date, special: SpecialPrices | None = None
) -> StayQuote:
    nights = (check_out - check_in).days
    days = [check_in + timedelta(days=day) for day in range(nights)]
    stay = sum((special or {}).get(day) or rate.on(day) for day in days)
    # Rounded half up to whole rupees, so no one sees a price like ₹21,813.75.
    tax = ((stay + rate.cleaning) * TAX_PERCENT + 5_000) // 10_000 * 100
    return StayQuote(
        nights=nights,
        lines=price_lines(nights, stay, rate.cleaning, tax),
        stay_minor=stay,
        cleaning_minor=rate.cleaning,
        tax_minor=tax,
        total=Money.of(stay + rate.cleaning + tax),
    )


def stay_cost_sql(
    weekday: ColumnElement[int],
    weekend: ColumnElement[int],
    cleaning: ColumnElement[int],
    check_in: date,
    check_out: date,
) -> ColumnElement[int]:
    """Cost before tax, for sorting. Tax rises with cost, so the order matches the full total."""
    weekday_nights, weekend_nights = _count_nights(check_in, check_out)
    return weekday * weekday_nights + weekend * weekend_nights + cleaning
