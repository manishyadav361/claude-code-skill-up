from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import Principal
from app.modules.users.models import User


async def ensure_user(session: AsyncSession, person: Principal) -> None:
    """Accounts are created by the web app, so a profile is made the first time one is needed."""
    query = insert(User).values(id=person.id, name=person.name)
    await session.execute(
        query.on_conflict_do_update(index_elements=[User.id], set_={"name": query.excluded.name})
    )
