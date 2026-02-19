from fastapi import Depends, HTTPException, status
from typing import List, Callable

from ..api.deps import get_current_user
from ..models.user import User


def require_role(roles: List[str]) -> Callable:
    def _guard(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "Insufficient role"},
            )
        return user

    return _guard
