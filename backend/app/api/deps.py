"""FastAPI dependency providers including JWT auth, API key verification, multi-tenant extraction, and RBAC guards."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from collections.abc import Callable, Generator
from datetime import datetime, timezone
from typing import Any

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.db.models import SessionLocal, TenantApiKey
from backend.app.ml.pipeline import BookingModelService, model_service

VALID_ROLES = {
    "Administrator",
    "Marketing Operator",
    "Revenue Manager",
    "Executive Viewer",
    "Data Scientist",
    "Integration Engineer",
}

_JWT_SECRET = os.getenv("JWT_SECRET", "aerointent-dev-jwt-secret-change-in-prod")
_JWT_TTL_SECONDS = 60 * 60 * 24  # 24 hours


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(val: str) -> bytes:
    padding = "=" * (-len(val) % 4)
    return base64.urlsafe_b64decode(val + padding)


def create_access_token(*, email: str, name: str, role: str, tenant_id: str) -> str:
    """Create a signed HS256 JWT token for SaaS workspace sessions."""
    if role not in VALID_ROLES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid role '{role}'.")
    now = int(time.time())
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload = _b64url_encode(
        json.dumps(
            {
                "sub": email,
                "name": name,
                "role": role,
                "tenant_id": tenant_id[:64],
                "iat": now,
                "exp": now + _JWT_TTL_SECONDS,
            },
            separators=(",", ":"),
        ).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = hmac.new(_JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url_encode(sig)}"


def decode_access_token(token: str) -> dict[str, Any]:
    """Verify an HS256 JWT token and return its claims."""
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed bearer token.")
    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(_JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    try:
        provided_sig = _b64url_decode(sig_b64)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature.") from exc

    if not hmac.compare_digest(expected_sig, provided_sig):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature.")

    try:
        claims = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload.") from exc

    if int(claims.get("exp", 0)) < int(time.time()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session token expired.")
    return claims


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _resolve_api_key(db: Session, raw_key: str) -> TenantApiKey:
    key_hash = hashlib.sha256(raw_key.strip().encode("utf-8")).hexdigest()
    record = (
        db.query(TenantApiKey)
        .filter(TenantApiKey.key_hash == key_hash, TenantApiKey.is_active.is_(True))
        .first()
    )
    if record is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or revoked API key.")
    record.last_used_at = datetime.now(timezone.utc)
    db.commit()
    return record


def get_tenant_id(
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    x_tenant_id: str | None = Header(default=None, alias="X-Tenant-ID"),
    db: Session = Depends(get_db),
) -> str:
    """Resolve tenant identifier from JWT Bearer token, X-API-Key, or X-Tenant-ID header."""
    if authorization and authorization.lower().startswith("bearer "):
        claims = decode_access_token(authorization[7:].strip())
        tid = str(claims.get("tenant_id", "")).strip()
        if tid:
            return tid[:64]
    if x_api_key and x_api_key.strip():
        record = _resolve_api_key(db, x_api_key)
        return record.tenant_id
    if x_tenant_id and x_tenant_id.strip():
        return x_tenant_id.strip()[:64]
    return "airline_default_prod"


def get_current_role(
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    x_role: str | None = Header(default=None, alias="X-Role"),
    db: Session = Depends(get_db),
) -> str:
    """Resolve RBAC role from JWT Bearer token, X-API-Key, or X-Role header."""
    if authorization and authorization.lower().startswith("bearer "):
        claims = decode_access_token(authorization[7:].strip())
        role = str(claims.get("role", "")).strip()
        if role in VALID_ROLES:
            return role
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Unknown RBAC role '{role}'.")
    if x_api_key and x_api_key.strip():
        record = _resolve_api_key(db, x_api_key)
        if record.role in VALID_ROLES:
            return record.role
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
