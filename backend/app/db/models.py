"""SQLAlchemy 2.0 ORM models for multi-tenant SaaS prediction, campaigns, and audit logs."""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

from backend.app.core.config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(settings.DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class PredictionAuditLog(Base):
    """Stores every real-time prediction with tenant isolation and hashed PII (NFR-07)."""

    __tablename__ = "prediction_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tenant_id: Mapped[str] = mapped_column(String(64), default="airline_default_prod", index=True)
    session_id: Mapped[str] = mapped_column(String(64), default="", index=True)
    customer_id_hash: Mapped[str] = mapped_column(String(64), index=True)
    route: Mapped[str] = mapped_column(String(16), default="UNKNOWN")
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
    """Tracks asynchronous Celery / background batch scoring jobs per tenant."""

    __tablename__ = "batch_scoring_jobs"

    job_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    tenant_id: Mapped[str] = mapped_column(String(64), default="airline_default_prod", index=True)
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


class CampaignRule(Base):
    """Tenant-scoped automated marketing/CRM trigger rules."""

    __tablename__ = "campaign_rules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tenant_id: Mapped[str] = mapped_column(String(64), default="airline_default_prod", index=True)
    name: Mapped[str] = mapped_column(String(128))
    min_probability: Mapped[float] = mapped_column(Float, default=0.40)
    max_probability: Mapped[float] = mapped_column(Float, default=0.80)
    route_category: Mapped[str] = mapped_column(String(64), default="ANY")
    action_type: Mapped[str] = mapped_column(String(64))
    webhook_url: Mapped[str] = mapped_column(String(512), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class ImmutableAuditEvent(Base):
    """Append-only tamper-evident governance audit ledger with SHA-256 checksum."""

    __tablename__ = "immutable_audit_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tenant_id: Mapped[str] = mapped_column(String(64), default="airline_default_prod", index=True)
    event_type: Mapped[str] = mapped_column(String(64))
    actor: Mapped[str] = mapped_column(String(128), default="system")
    payload_json: Mapped[str] = mapped_column(Text)
    checksum: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    @staticmethod
    def compute_checksum(tenant_id: str, event_type: str, payload_json: str) -> str:
        raw = f"{tenant_id}|{event_type}|{payload_json}".encode("utf-8")
        return hashlib.sha256(raw).hexdigest()


class UsageMeteringEvent(Base):
    """Commercial metering telemetry for API calls, batch rows, and search events."""

    __tablename__ = "usage_metering_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tenant_id: Mapped[str] = mapped_column(String(64), default="airline_default_prod", index=True)
    event_type: Mapped[str] = mapped_column(String(32), index=True)
    units: Mapped[int] = mapped_column(Integer, default=1)
    latency_ms: Mapped[float] = mapped_column(Float, default=0.0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class TenantApiKey(Base):
    """Workspace-scoped API keys for programmatic client integrations."""

    __tablename__ = "tenant_api_keys"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tenant_id: Mapped[str] = mapped_column(String(64), default="airline_default_prod", index=True)
    name: Mapped[str] = mapped_column(String(128))
    key_prefix: Mapped[str] = mapped_column(String(24), index=True)
    key_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    role: Mapped[str] = mapped_column(String(64), default="Integration Engineer")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


def init_db() -> None:
    """Create database tables if they do not exist."""
    Base.metadata.create_all(bind=engine)
