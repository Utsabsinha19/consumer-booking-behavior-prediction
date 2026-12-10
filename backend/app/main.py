"""FastAPI application entrypoint."""

from __future__ import annotations

import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Ensure `backend/` is on sys.path and `app/__init__.py` runs even when loaded
# directly by file path (e.g. Vercel's `entrypoint: "app/main.py"`).
_SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(_SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(_SERVICE_ROOT))
if "backend" not in sys.modules:
    import app as _app_pkg  # noqa: F401

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.routes import router as api_router
from backend.app.core.config import settings
from backend.app.db.models import init_db
from backend.app.ml.pipeline import model_service

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize relational schema and preload serialized ML pipeline on startup."""
    try:
        init_db()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Database init warning: %s", exc)
    try:
        if settings.MODEL_PATH.exists():
            model_service.load()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Model preload warning: %s", exc)
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise ML inference and batch scoring API for airline booking conversion prediction.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)
app.include_router(api_router, prefix="/v1")
