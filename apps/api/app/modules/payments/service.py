from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.payments.models import Payment, PaymentEvent
from app.modules.payments.providers import Outcome, PaymentMethod, ProviderEvent, provider


async def charge(
    session: AsyncSession,
    booking_id: UUID,
    amount: int,
    method: PaymentMethod,
    outcome: Outcome,
) -> ProviderEvent:
    payment_id = uuid4()
    event = await provider.charge(payment_id, amount, outcome)
    session.add(
        Payment(
            id=payment_id,
            booking_id=booking_id,
            provider=event.provider,
            provider_ref=event.ref,
            method=method,
            amount=amount,
            status="pending",
        )
    )
    await session.flush()
    return event


async def record(session: AsyncSession, event: ProviderEvent) -> Payment | None:
    """Saves how a payment went. Returns None if this event was handled before."""
    is_new = await session.scalar(
        insert(PaymentEvent)
        .values(provider=event.provider, id=event.id)
        .on_conflict_do_nothing()
        .returning(PaymentEvent.id)
    )
    if is_new is None:
        return None
    payment = await session.scalar(
        select(Payment)
        .where(Payment.provider == event.provider, Payment.provider_ref == event.ref)
        .with_for_update()
    )
    if payment is None or payment.status != "pending":
        return None
    payment.status = event.outcome
    return payment


async def refund(session: AsyncSession, booking_id: UUID, amount: int) -> None:
    """Gives back part or all of what was paid, at most once per booking."""
    payment = await session.scalar(
        select(Payment)
        .where(Payment.booking_id == booking_id, Payment.status == "succeeded")
        .with_for_update()
    )
    if payment is None or amount == 0 or payment.refunded_amount > 0:
        return
    await provider.refund(payment.provider_ref, amount)
    payment.refunded_amount = amount


async def get_paid(session: AsyncSession, booking_ids: set[UUID]) -> dict[UUID, Payment]:
    rows = await session.scalars(
        select(Payment).where(Payment.booking_id.in_(booking_ids), Payment.status == "succeeded")
    )
    return {payment.booking_id: payment for payment in rows}
