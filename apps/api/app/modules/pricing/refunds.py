"""What a guest gets back when they cancel."""

from dataclasses import dataclass
from datetime import date, timedelta

HALF_REFUND_DAYS = 2


@dataclass(frozen=True)
class RefundTerms:
    """The last day for each refund, in the home's time zone. Null means never."""

    free_until: date | None
    half_until: date | None


def refund_terms(check_in: date, free_days: int | None) -> RefundTerms:
    if free_days is None:
        return RefundTerms(None, None)
    half = check_in - timedelta(days=HALF_REFUND_DAYS) if free_days > HALF_REFUND_DAYS else None
    return RefundTerms(check_in - timedelta(days=free_days), half)


def refund_for_guest(total: int, terms: RefundTerms, on: date) -> int:
    if terms.free_until and on <= terms.free_until:
        return total
    if terms.half_until and on <= terms.half_until:
        # Rounded half up to whole rupees.
        return (total + 100) // 200 * 100
    return 0
