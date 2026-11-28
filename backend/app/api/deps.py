"""FastAPI dependency providers."""

from __future__ import annotations

from collections.abc import Generator

from sqlalchemy.orm import Session

from backend.app.db.models import SessionLocal
from backend.app.ml.pipeline import BookingModelService, model_service


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_model_service() -> BookingModelService:
    """Return the loaded ML model service singleton."""
    if not model_service.is_loaded:
        model_service.load()
    return model_service
