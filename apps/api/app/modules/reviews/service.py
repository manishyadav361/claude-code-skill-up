from datetime import date
from typing import Any
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.reviews.models import Review
from app.modules.users import User


class ReviewItem(BaseModel):
    id: UUID
    author: str
    written_on: date
    rating: int
    body: str


class ReviewScores(BaseModel):
    cleanliness: float
    accuracy: float
    location: float
    value: float


class HomeReviews(BaseModel):
    """`scores` is null until someone has reviewed the home."""

    scores: ReviewScores | None
    latest: list[ReviewItem]


async def read_reviews(session: AsyncSession, listing_id: UUID, limit: int = 6) -> HomeReviews:
    row = (
        await session.execute(
            select(
                *(
                    func.round(func.avg(column), 1)
                    for column in (
                        Review.cleanliness,
                        Review.accuracy,
                        Review.location,
                        Review.value,
                    )
                )
            ).where(Review.listing_id == listing_id)
        )
    ).one()
    averages: list[Any] = list(row)
    rows = await session.execute(
        select(Review, User.name)
        .join(User, User.id == Review.author_id)
        .where(Review.listing_id == listing_id)
        .order_by(Review.written_on.desc(), Review.id)
        .limit(limit)
    )
    return HomeReviews(
        scores=None
        if averages[0] is None
        else ReviewScores(
            cleanliness=averages[0],
            accuracy=averages[1],
            location=averages[2],
            value=averages[3],
        ),
        latest=[
            ReviewItem(
                id=review.id,
                author=name,
                written_on=review.written_on,
                rating=review.rating,
                body=review.body,
            )
            for review, name in rows
        ],
    )
