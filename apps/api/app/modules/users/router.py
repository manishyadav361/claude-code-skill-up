from fastapi import APIRouter

from app.core.auth import Principal, PrincipalDep
from app.core.errors import ErrorBody

router = APIRouter(prefix="/me", tags=["users"])


@router.get(
    "",
    operation_id="getMe",
    responses={401: {"model": ErrorBody}, 503: {"model": ErrorBody}},
)
async def get_me(principal: PrincipalDep) -> Principal:
    """The signed-in person, as this service sees them."""
    return principal
