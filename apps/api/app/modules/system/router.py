from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import SessionDep
from app.core.errors import AppError, ErrorBody

router = APIRouter(tags=["system"])

REQUIRED_EXTENSIONS = frozenset({"postgis", "vector", "btree_gist", "pg_trgm"})


class Health(BaseModel):
    status: Literal["ok"] = "ok"


class Readiness(BaseModel):
    status: Literal["ready"] = "ready"
    extensions: list[str]


@router.get("/health", operation_id="getHealth")
async def health() -> Health:
    """The process is running. Never touches the database."""
    return Health()


@router.get("/ready", operation_id="getReadiness", responses={503: {"model": ErrorBody}})
async def ready(session: SessionDep) -> Readiness:
    """The database is reachable and has every extension the app needs."""
    try:
        rows = await session.scalars(text("select extname from pg_extension"))
        installed = REQUIRED_EXTENSIONS.intersection(rows.all())
    except (SQLAlchemyError, OSError) as exc:
        raise AppError(503, "database_unavailable", "The database is unavailable.") from exc
    if installed != REQUIRED_EXTENSIONS:
        raise AppError(503, "database_not_migrated", "Run the database migrations.")
    return Readiness(extensions=sorted(installed))
