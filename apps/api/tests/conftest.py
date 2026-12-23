from collections.abc import AsyncIterator, Iterator

import httpx
import pytest
from fastapi import FastAPI
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import build_engine, get_session
from app.main import create_app
from tests.integration_db import build_test_database


@pytest.fixture
def app() -> Iterator[FastAPI]:
    application = create_app()
    yield application
    application.dependency_overrides.clear()


@pytest.fixture
async def client(app: FastAPI) -> AsyncIterator[httpx.AsyncClient]:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http:
        yield http


@pytest.fixture(scope="session")
def database_url() -> str:
    return build_test_database()


@pytest.fixture
async def session(database_url: str) -> AsyncIterator[AsyncSession]:
    """Everything a test writes is undone afterwards."""
    engine = build_engine(database_url)
    async with engine.connect() as connection:
        outer = await connection.begin()
        async with AsyncSession(
            connection, join_transaction_mode="create_savepoint", expire_on_commit=False
        ) as opened:
            yield opened
        await outer.rollback()
    await engine.dispose()


@pytest.fixture
def seeded_app(app: FastAPI, session: AsyncSession) -> FastAPI:
    app.dependency_overrides[get_session] = lambda: session
    return app
