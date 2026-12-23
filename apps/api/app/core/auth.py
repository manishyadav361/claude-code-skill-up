from functools import lru_cache
from typing import Annotated, Any

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ValidationError

from app.core.config import Settings, get_settings
from app.core.errors import AppError

# Asymmetric algorithms only: accepting HS* would let a public key be used as a secret.
ALLOWED_ALGORITHMS = ["EdDSA", "ES256"]

_bearer = HTTPBearer(auto_error=False, description="Short-lived token issued by the web app")


class Principal(BaseModel):
    """The verified caller. Built only from signed claims."""

    id: str
    name: str


@lru_cache
def get_jwks_client() -> jwt.PyJWKClient:
    return jwt.PyJWKClient(get_settings().auth_jwks_url, cache_keys=True, lifespan=600, timeout=5)


def _unauthorized() -> AppError:
    return AppError(401, "unauthenticated", "Sign in to continue.")


# Deliberately sync: PyJWKClient blocks on I/O, so FastAPI runs this in its thread pool.
def get_principal(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    settings: Annotated[Settings, Depends(get_settings)],
    jwks: Annotated[jwt.PyJWKClient, Depends(get_jwks_client)],
) -> Principal:
    if credentials is None:
        raise _unauthorized()
    try:
        key = jwks.get_signing_key_from_jwt(credentials.credentials)
        claims: dict[str, Any] = jwt.decode(
            credentials.credentials,
            key,
            algorithms=ALLOWED_ALGORITHMS,
            audience=settings.auth_audience,
            issuer=settings.auth_issuer,
            options={"require": ["exp", "iat", "sub", "iss", "aud"]},
        )
        return Principal(id=claims["sub"], name=claims.get("name") or "")
    except jwt.PyJWKClientConnectionError as exc:
        raise AppError(503, "auth_unavailable", "Sign-in is unavailable. Try again soon.") from exc
    except (jwt.PyJWTError, ValidationError) as exc:
        raise _unauthorized() from exc


PrincipalDep = Annotated[Principal, Depends(get_principal)]
