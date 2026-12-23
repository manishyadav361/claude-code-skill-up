from datetime import date, timedelta

import pytest

from app.core.money import Money
from app.modules.pricing import NightlyRate, quote_stay, refund_for_guest, refund_terms

LAKE_HOUSE = NightlyRate(weekday=577_500, weekend=690_000, cleaning=120_000)


def test_adds_weekend_nights_cleaning_and_tax() -> None:
    quote = quote_stay(LAKE_HOUSE, date(2027, 3, 12), date(2027, 3, 18))
    assert [(line.label, line.amount.text) for line in quote.lines] == [
        ("6 nights", "₹36,900"),
        ("Cleaning", "₹1,200"),
        ("Taxes (5%)", "₹1,905"),
    ]
    assert quote.total.text == "₹40,005"


def test_only_friday_and_saturday_nights_cost_the_weekend_price() -> None:
    rate = NightlyRate(weekday=100, weekend=1_000, cleaning=0)
    sunday_to_friday = quote_stay(rate, date(2027, 3, 14), date(2027, 3, 19))
    friday_to_sunday = quote_stay(rate, date(2027, 3, 12), date(2027, 3, 14))
    assert sunday_to_friday.lines[0].amount.minor == 500
    assert friday_to_sunday.lines[0].amount.minor == 2_000


def test_lines_always_add_up_to_the_total() -> None:
    rate = NightlyRate(weekday=333_33, weekend=444_47, cleaning=55_51)
    quote = quote_stay(rate, date(2027, 3, 10), date(2027, 3, 13))
    assert sum(line.amount.minor for line in quote.lines) == quote.total.minor


def test_tax_is_rounded_to_whole_rupees() -> None:
    quote = quote_stay(LAKE_HOUSE, date(2027, 3, 19), date(2027, 3, 22))
    assert quote.lines[-1].amount.text == "₹1,039"
    assert quote.total.text == "₹21,814"


@pytest.mark.parametrize(
    ("free_days", "days_before", "refund"),
    [
        (7, 7, 4_000_500),
        (7, 6, 2_000_300),
        (7, 2, 2_000_300),
        (7, 1, 0),
        (1, 1, 4_000_500),
        (1, 0, 0),
        (None, 90, 0),
    ],
)
def test_refund_depends_on_how_early_you_cancel(
    free_days: int | None, days_before: int, refund: int
) -> None:
    check_in = date(2027, 3, 12)
    terms = refund_terms(check_in, free_days)
    assert refund_for_guest(4_000_500, terms, check_in - timedelta(days=days_before)) == refund


def test_free_cleaning_is_left_out() -> None:
    rate = NightlyRate(weekday=100_000, weekend=100_000, cleaning=0)
    quote = quote_stay(rate, date(2027, 3, 10), date(2027, 3, 11))
    assert [line.label for line in quote.lines] == ["1 night", "Taxes (5%)"]


@pytest.mark.parametrize(
    ("minor", "text"),
    [
        (0, "₹0"),
        (99_900, "₹999"),
        (100_000, "₹1,000"),
        (16_350_000, "₹1,63,500"),
        (1_234_567_800, "₹1,23,45,678"),
        (123_450, "₹1,234.50"),
    ],
)
def test_money_uses_indian_grouping(minor: int, text: str) -> None:
    assert Money.of(minor).text == text
