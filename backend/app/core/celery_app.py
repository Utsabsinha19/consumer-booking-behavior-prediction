"""Celery application configuration backed by Redis (optional in serverless)."""

from __future__ import annotations

from backend.app.core.config import settings

try:
    from celery import Celery

    celery_app = Celery(
        "booking_prediction_worker",
        broker=settings.CELERY_BROKER_URL,
        backend=settings.CELERY_RESULT_BACKEND,
        include=["backend.app.tasks.batch_tasks"],
    )
    celery_app.conf.update(
        task_serializer="json",
        accept_content=["json"],
        result_serializer="json",
        timezone="UTC",
        enable_utc=True,
        task_track_started=True,
        broker_connection_retry_on_startup=False,
    )
except ImportError:
    celery_app = None
