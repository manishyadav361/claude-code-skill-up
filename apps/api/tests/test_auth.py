import time
from dataclasses import dataclass
from typing import Any

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi import FastAPI

from app.core.auth import get_jwks_client

TRUSTED_KEY = Ed25519PrivateKey.generate()


@dataclass
class StubJwks:
    """Stands in for the web app's public key endpoint."""

    error: Exception | None = None

    def get_signing_key_from_jwt(self, _: str) -> Any:
        if self.error:
            raise self.error
        return TRUSTED_KEY.public_key()


def make_token(key: Ed25519PrivateKey = TRUSTED_KEY, **overrides: Any) -> str:
    now = int(time.time())
    claims = {
        "sub": "user_1",
        "name": "Asha",
        "iss": "http://localhost:3000",
        "aud": "tarry-api",
        "iat": now,
        "exp": now + 300,
    } | overrides
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, key, algorithm="EdDSA")


@pytest.fixture(autouse=True)
def trusted_jwks(app: FastAPI) -> None:
    app.dependency_overrides[get_jwks_client] = lambda: StubJwks()


async def get_me(client: httpx.AsyncClient, token: str | None) -> httpx.Response:
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    return await client.get("/v1/me", headers=headers)


async def test_returns_the_person_in_a_valid_token(client: httpx.AsyncClient) -> None:
    response = await get_me(client, make_token())
    assert response.status_code == 200
    assert response.json() == {"id": "user_1", "name": "Asha"}


@pytest.mark.parametrize(
    "token",
    [
        pytest.param(None, id="missing"),
        pytest.param("not-a-token", id="malformed"),
        pytest.param(make_token(exp=int(time.time()) - 10), id="expired"),
        pytest.param(make_token(aud="another-service"), id="wrong audience"),
        pytest.param(make_token(iss="https://evil.example"), id="wrong issuer"),
        pytest.param(make_token(sub=None), id="no subject"),
        pytest.param(make_token(key=Ed25519PrivateKey.generate()), id="untrusted key"),
        pytest.param(jwt.encode({"sub": "user_1"}, "x" * 32, algorithm="HS256"), id="symmetric"),
    ],
)
async def test_rejects_an_unacceptable_token(client: httpx.AsyncClient, token: str | None) -> None:
    response = await get_me(client, token)
    assert response.status_code == 401
    assert response.json()["code"] == "unauthenticated"


async def test_reports_unavailable_when_keys_cannot_be_fetched(
    app: FastAPI, client: httpx.AsyncClient
) -> None:
    down = StubJwks(error=jwt.PyJWKClientConnectionError("down"))
    app.dependency_overrides[get_jwks_client] = lambda: down
    response = await get_me(client, make_token())
    assert response.status_code == 503
