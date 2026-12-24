from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from .database import get_supabase

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedStaff(BaseModel):
    id: str
    email: str


def verify_supabase_staff(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthenticatedStaff:
    """Validates a Supabase Auth JWT access token passed as Bearer <token>."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Supabase Bearer authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials.strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty authentication token",
        )

    supabase = get_supabase()
    try:
        user_response = supabase.auth.get_user(token)
        user = getattr(user_response, "user", None)
        if not user:
            raise ValueError("Invalid user session")
        return AuthenticatedStaff(
            id=str(user.id),
            email=str(user.email or "staff@shelterfinder.org"),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired Supabase session: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
