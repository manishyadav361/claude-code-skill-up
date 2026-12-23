import asyncio

from alembic import context
from sqlalchemy import Connection

from app.core.config import get_settings
from app.core.db import build_engine
from app.tables import User

target_metadata = User.metadata


def _is_ours(_object: object, name: str | None, kind: str, *_rest: object) -> bool:
    # PostGIS keeps its own table next to ours.
    return not (kind == "table" and name == "spatial_ref_sys")


def _run(connection: Connection) -> None:
    # Only the default schema is ours; Better Auth manages the "auth" schema.
    context.configure(
        connection=connection, target_metadata=target_metadata, include_object=_is_ours
    )
    with context.begin_transaction():
        context.run_migrations()


async def _main() -> None:
    engine = build_engine(str(get_settings().database_url))
    async with engine.connect() as connection:
        await connection.run_sync(_run)
    await engine.dispose()


asyncio.run(_main())
