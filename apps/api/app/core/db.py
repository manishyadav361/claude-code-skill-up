from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Base for every table owned by this service."""


def build_engine(url: str) -> AsyncEngine:
    # pool_pre_ping recovers connections dropped while a serverless database slept.
    return create_async_engine(url, pool_pre_ping=True, pool_size=5, max_overflow=5)


engine = build_engine(str(get_settings().database_url))
session_factory = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with session_factory() as session:
        yield session


SessionDep = Annotated[AsyncSession, Depends(get_session)]
