"""SQLAlchemy 2.0 ORM models for prediction audit logs and batch scoring jobs."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, Integer, String, Text, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

from backend.app.core.config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(settings.DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class PredictionAuditLog(Base):
    """Stores every real-time prediction with hashed PII and model version (NFR-07)."""

    __tablename__ = "prediction_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id_hash: Mapped[str] = mapped_column(String(64), index=True)
    prediction_label: Mapped[int] = mapped_column(Integer)
    booking_probability: Mapped[float] = mapped_column(Float)
    conversion_tier: Mapped[str] = mapped_column(String(32))
    model_version: Mapped[str] = mapped_column(String(32))
    latency_ms: Mapped[float] = mapped_column(Float)
    feature_snapshot_json: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class BatchScoringJob(Base):
    """Tracks asynchronous Celery / background batch scoring jobs."""

    __tablename__ = "batch_scoring_jobs"

    job_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    status: Mapped[str] = mapped_column(String(32), default="QUEUED", index=True)
    filename: Mapped[str] = mapped_column(String(255))
    total_records: Mapped[int] = mapped_column(Integer, default=0)
    processed_records: Mapped[int] = mapped_column(Integer, default=0)
    high_intent_count: Mapped[int] = mapped_column(Integer, default=0)
    medium_intent_count: Mapped[int] = mapped_column(Integer, default=0)
    low_intent_count: Mapped[int] = mapped_column(Integer, default=0)
    mean_probability: Mapped[float] = mapped_column(Float, default=0.0)
    histogram_json: Mapped[str] = mapped_column(Text, default="[]")
    input_path: Mapped[str] = mapped_column(String(512))
    output_path: Mapped[str] = mapped_column(String(512), default="")
    error_message: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


def init_db() -> None:
    """Create database tables if they do not exist."""
    Base.metadata.create_all(bind=engine)
