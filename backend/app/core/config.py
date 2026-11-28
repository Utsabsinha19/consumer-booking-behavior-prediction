"""Application configuration settings."""

from __future__ import annotations

import os
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1]
SERVICE_ROOT = APP_DIR.parent
ARTIFACTS_DIR = APP_DIR / "ml" / "artifacts"

# Detect serverless / read-only filesystem (Vercel / AWS Lambda)
_DATA_CANDIDATE = SERVICE_ROOT.parent / "data"
_IS_READONLY = bool(
    os.getenv("VERCEL")
    or os.getenv("VERCEL_ENV")
    or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
    or not os.access(SERVICE_ROOT, os.W_OK)
)

BATCH_STORAGE_DIR = Path("/tmp/batch_jobs") if _IS_READONLY else (_DATA_CANDIDATE / "batch_jobs")
DEFAULT_SQLITE_PATH = Path("/tmp/booking_system.db") if _IS_READONLY else (_DATA_CANDIDATE / "booking_system.db")


class Settings:
    PROJECT_NAME: str = "Consumer Booking Behavior Prediction API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{DEFAULT_SQLITE_PATH.as_posix()}",
    )
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    CELERY_BROKER_URL: str = os.getenv("CELERY_BROKER_URL", REDIS_URL)
    CELERY_RESULT_BACKEND: str = os.getenv("CELERY_RESULT_BACKEND", REDIS_URL)

    MODEL_PATH: Path = Path(os.getenv("MODEL_PATH", str(ARTIFACTS_DIR / "booking_model_v1.joblib")))
    METRICS_PATH: Path = Path(os.getenv("METRICS_PATH", str(ARTIFACTS_DIR / "model_metrics.json")))
    BATCH_DIR: Path = Path(os.getenv("BATCH_DIR", str(BATCH_STORAGE_DIR)))

    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://frontend:3000",
    ]


settings = Settings()
try:
    settings.BATCH_DIR.mkdir(parents=True, exist_ok=True)
except OSError:
    settings.BATCH_DIR = Path("/tmp/batch_jobs")
    settings.BATCH_DIR.mkdir(parents=True, exist_ok=True)
