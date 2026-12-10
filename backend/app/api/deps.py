"""FastAPI dependency providers including multi-tenant extraction and RBAC guards."""

from __future__ import annotations

from collections.abc import Callable, Generator

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.db.models import SessionLocal
from backend.app.ml.pipeline import BookingModelService, model_service

VALID_ROLES = {
    "Administrator",
    "Marketing Operator",
    "Revenue Manager",
    "Executive Viewer",
    "Data Scientist",
    "Integration Engineer",
}


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_tenant_id(x_tenant_id: str | None = Header(default=None, alias="X-Tenant-ID")) -> str:
    """Extract tenant identifier from ingress header, defaulting to airline_default_prod."""
    if x_tenant_id and x_tenant_id.strip():
        return x_tenant_id.strip()[:64]
    return "airline_default_prod"


def get_current_role(x_role: str | None = Header(default=None, alias="X-Role")) -> str:
    """Extract persona role from X-Role header, defaulting to Administrator."""
    if x_role and x_role.strip():
        role = x_role.strip()
        if role not in VALID_ROLES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Unknown RBAC role '{role}'.",
            )
        return role
    return "Administrator"


def require_roles(*allowed_roles: str) -> Callable[[str], str]:
    """FastAPI dependency factory enforcing least-privilege Persona-to-RBAC permissions."""

    def _checker(role: str = Depends(get_current_role)) -> str:
        if role not in allowed_roles and role != "Administrator":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{role}' is not authorized for this operation. Required: {list(allowed_roles)}",
            )
        return role

    return _checker


def get_model_service() -> BookingModelService:
    """Return the loaded ML model service singleton."""
    if not model_service.is_loaded:
        model_service.load()
    return model_service
