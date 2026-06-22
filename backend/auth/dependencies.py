"""
auth/dependencies.py
--------------------
Stub that simulates Module 1's JWT authentication middleware.
In production this would validate the Bearer token against the users DB.
For this module we accept a fixed dev-token and return mock user objects
so all endpoints can be exercised without the real auth service running.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional

security = HTTPBearer(auto_error=False)


class CurrentUser(BaseModel):
    id: int
    username: str
    role: str          # "admin" | "nurse" | "doctor"
    full_name: str


# ---------------------------------------------------------------------------
# Mock user store  – replace with real JWT decode in production
# ---------------------------------------------------------------------------
MOCK_USERS = {
    "admin-token": CurrentUser(id=1, username="admin", role="admin",     full_name="Dr. Admin"),
    "nurse-token": CurrentUser(id=2, username="nurse1", role="nurse",    full_name="Nurse Alice"),
    "nurse2-token": CurrentUser(id=3, username="nurse2", role="nurse",   full_name="Nurse Bob"),
    "doctor-token": CurrentUser(id=4, username="doctor1", role="doctor", full_name="Dr. Sarah Kim"),
}

DEFAULT_DEV_USER = CurrentUser(id=1, username="admin", role="admin", full_name="Dev Admin")


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> CurrentUser:
    """Return the authenticated user or raise 401."""
    if credentials is None:
        # Dev-mode: allow unauthenticated access as admin
        return DEFAULT_DEV_USER
    token = credentials.credentials
    user = MOCK_USERS.get(token)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    return user


def require_role(*roles: str):
    """Dependency factory that enforces role-based access."""
    def _checker(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {list(roles)}",
            )
        return current_user
    return _checker
