from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import jwt
from passlib.context import CryptContext

from .config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(p: str) -> str:
    return pwd_context.hash(p)


def verify_password(p: str, hashed: str) -> bool:
    return pwd_context.verify(p, hashed)


def _jwt_encode(payload: Dict[str, Any], secret: str, ttl: timedelta) -> str:
    now = datetime.now(timezone.utc)
    exp = now + ttl
    data = {
        **payload,
        "iss": settings.JWT_ISSUER,
        "aud": settings.JWT_AUDIENCE,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    return jwt.encode(data, secret, algorithm="HS256")


def _jwt_decode(token: str, secret: str) -> Dict[str, Any]:
    return jwt.decode(
        token,
        secret,
        algorithms=["HS256"],
        audience=settings.JWT_AUDIENCE,
        issuer=settings.JWT_ISSUER,
    )


def create_access_token(user_id: int, role: str) -> str:
    return _jwt_encode(
        {"sub": str(user_id), "role": role, "type": "access"},
        settings.JWT_ACCESS_SECRET,
        timedelta(minutes=settings.JWT_ACCESS_TTL_MIN),
    )


def create_refresh_token(user_id: int, role: str) -> str:
    return _jwt_encode(
        {"sub": str(user_id), "role": role, "type": "refresh"},
        settings.JWT_REFRESH_SECRET,
        timedelta(days=settings.JWT_REFRESH_TTL_DAYS),
    )


def decode_access_token(token: str) -> Dict[str, Any]:
    data = _jwt_decode(token, settings.JWT_ACCESS_SECRET)
    if data.get("type") != "access":
        raise jwt.InvalidTokenError("Not an access token")
    return data


def decode_refresh_token(token: str) -> Dict[str, Any]:
    data = _jwt_decode(token, settings.JWT_REFRESH_SECRET)
    if data.get("type") != "refresh":
        raise jwt.InvalidTokenError("Not a refresh token")
    return data
