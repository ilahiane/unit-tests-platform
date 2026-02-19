# app/api/routers/auth.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from ...db.session import get_session
from ...models import User
from ...core.security import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
)
from ...schemas.auth import LoginIn, TokenOut, RefreshIn
from ...schemas.common import Ok
from ..deps import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == payload.email)).first()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "BAD_CREDENTIALS", "message": "Invalid email/password"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "INACTIVE", "message": "User inactive"},
        )

    return TokenOut(
        access_token=create_access_token(user.id, user.role),
        refresh_token=create_refresh_token(user.id, user.role),
    )


@router.post("/refresh", response_model=TokenOut)
def refresh(payload: RefreshIn, session: Session = Depends(get_session)):
    try:
        data = decode_refresh_token(payload.refresh_token)
        user_id = int(data["sub"])
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTH", "message": "Invalid refresh token"},
        )

    user = session.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTH", "message": "Invalid user"},
        )

    return TokenOut(
        access_token=create_access_token(user.id, user.role),
        refresh_token=create_refresh_token(user.id, user.role),
    )


@router.get("/me")
def me(current: User = Depends(get_current_user)):
    # Si tu veux group_id: tu peux le lire via student_profiles si besoin
    return {
        "id": current.id,
        "full_name": current.full_name,
        "email": current.email,
        "role": current.role,
    }


@router.post("/logout", response_model=Ok)
def logout(_: User = Depends(get_current_user)):
    return Ok(ok=True)
