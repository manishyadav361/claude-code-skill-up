from collections.abc import AsyncIterator

import httpx
import pytest
from fastapi import FastAPI
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import build_engine, get_session


async def test_health_does_not_need_a_database(client: httpx.AsyncClient) -> None:
    assert (await client.get("/health")).json() == {"status": "ok"}


@pytest.mark.parametrize("path", ["/docs", "/reference", "/openapi.json"])
async def test_api_docs_are_served(client: httpx.AsyncClient, path: str) -> None:
    assert (await client.get(path)).status_code == 200


def use_database(app: FastAPI, url: str) -> None:
    async def session() -> AsyncIterator[AsyncSession]:
        engine = build_engine(url)
        async with AsyncSession(engine) as open_session:
            yield open_session
        await engine.dispose()

    app.dependency_overrides[get_session] = session


async def test_ready_reports_an_unreachable_database(
    app: FastAPI, client: httpx.AsyncClient
) -> None:
    use_database(app, "postgresql+asyncpg://nobody:nothing@127.0.0.1:1/none")
    response = await client.get("/ready")
    assert response.status_code == 503
    assert response.json()["code"] == "database_unavailable"


@pytest.mark.integration
async def test_ready_confirms_required_extensions(app: FastAPI, client: httpx.AsyncClient) -> None:
    use_database(app, str(get_settings().database_url))
    response = await client.get("/ready")
    assert response.json() == {
        "status": "ready",
        "extensions": ["btree_gist", "pg_trgm", "postgis", "vector"],
    }
