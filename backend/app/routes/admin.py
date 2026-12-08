"""Admin authentication endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import get_settings
from app.schemas.hospital import AdminLoginRequest, AdminTokenResponse
from app.services.auth_service import create_admin_token, require_admin, verify_admin_credentials

router = APIRouter(prefix="/api/admin", tags=["Admin Auth"])


@router.post("/login", response_model=AdminTokenResponse)
def admin_login(payload: AdminLoginRequest):
    """Authenticate hospital staff/admin and issue a JWT bearer token."""
    if not verify_admin_credentials(payload.username, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    settings = get_settings()
    token = create_admin_token(payload.username.strip())
    return AdminTokenResponse(
        access_token=token,
        username=payload.username.strip(),
        expires_in_minutes=settings.jwt_expire_minutes,
    )


@router.get("/me")
def admin_me(admin_user: str = Depends(require_admin)):
    """Verify current admin session."""
    return {"username": admin_user, "role": "admin"}
