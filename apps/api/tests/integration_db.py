"""A database of its own for tests, rebuilt each run. Your local data is never touched."""

import asyncio
import os
import subprocess
import sys
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.engine import make_url

from app.core.config import get_settings
from app.core.db import build_engine
from seed.__main__ import load, require_local


async def _create(name: str, admin_url: str) -> None:
    engine = build_engine(admin_url)
    async with engine.connect() as connection:
        outside = await connection.execution_options(isolation_level="AUTOCOMMIT")
        await outside.execute(text(f'drop database if exists "{name}" with (force)'))
        await outside.execute(text(f'create database "{name}"'))
    await engine.dispose()


async def _fill(url: str) -> None:
    engine = build_engine(url)
    async with engine.begin() as connection:
        await load(connection)
    await engine.dispose()


def build_test_database() -> str:
    settings = get_settings()
    require_local(settings)
    admin_url = str(settings.database_url)
    name = f"tarry_test_{os.environ.get('PYTEST_XDIST_WORKER', 'main')}"
    url = make_url(admin_url).set(database=name).render_as_string(hide_password=False)
    asyncio.run(_create(name, admin_url))
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=Path(__file__).parent.parent,
        env=os.environ | {"DATABASE_URL": url},
        check=True,
        capture_output=True,
    )
    asyncio.run(_fill(url))
    return url
