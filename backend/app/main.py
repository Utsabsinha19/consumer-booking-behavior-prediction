"""FastAPI application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.routes import router as api_router
from backend.app.core.config import settings
from backend.app.db.models import init_db
from backend.app.ml.pipeline import model_service


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize relational schema and preload serialized ML pipeline on startup."""
    init_db()
    if settings.MODEL_PATH.exists():
        model_service.load()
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
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)
