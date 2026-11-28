"""REST API endpoints for single-record inference, batch scoring, and model analytics."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.app.api.deps import get_db, get_model_service
from backend.app.core.config import settings
from backend.app.db.models import BatchScoringJob, PredictionAuditLog
from backend.app.ml.features import hash_customer_id
from backend.app.ml.pipeline import BookingModelService
from backend.app.schemas.prediction import (
    BatchJobResponse,
    BatchJobStatusResponse,
    HealthResponse,
    SinglePredictionRequest,
    SinglePredictionResponse,
)
from backend.app.tasks.batch_tasks import execute_batch_scoring, process_batch_scoring

router = APIRouter()

MAX_BATCH_ROWS = 50_000


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check(service: BookingModelService = Depends(get_model_service)) -> HealthResponse:
    """Verify API readiness and ML pipeline availability."""
    return HealthResponse(
        status="healthy",
        model_loaded=service.is_loaded,
        model_version=service.model_version,
    )


@router.get("/model/metrics", tags=["Analytics"])
def get_model_metrics(service: BookingModelService = Depends(get_model_service)) -> dict[str, Any]:
    """Return cross-validated benchmarks, ROC/PR curves, threshold sweep, and feature importance."""
    metrics = service.get_metrics()
    if not metrics:
        raise HTTPException(status_code=404, detail="Model evaluation metrics not found.")
    return metrics


@router.post("/predict", response_model=SinglePredictionResponse, tags=["Inference"])
def predict_single_booking(
    payload: SinglePredictionRequest,
    db: Session = Depends(get_db),
    service: BookingModelService = Depends(get_model_service),
) -> SinglePredictionResponse:
    """Score a single customer booking session and persist an audit log with hashed PII."""
    payload_dict = payload.model_dump()
    result = service.predict_single(payload_dict, threshold=payload.threshold)

    audit = PredictionAuditLog(
        customer_id_hash=hash_customer_id(payload.customer_id),
        prediction_label=result["prediction_label"],
        booking_probability=result["booking_probability"],
        conversion_tier=result["conversion_tier"],
        model_version=result["model_version"],
        latency_ms=result["inference_latency_ms"],
        feature_snapshot_json=json.dumps({k: v for k, v in payload_dict.items() if k != "customer_id"}),
    )
    db.add(audit)
    db.commit()

    return SinglePredictionResponse(**result)


@router.post(
    "/batch-predict",
    response_model=BatchJobResponse,
    status_code=status.HTTP_202_ACCEPTED,
    tags=["Batch Inference"],
)
async def submit_batch_prediction(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    threshold: float = Form(0.50),
    db: Session = Depends(get_db),
) -> BatchJobResponse:
    """Ingest a CSV of up to 50,000 booking records and dispatch asynchronous batch scoring."""
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported for batch scoring.")

    job_id = f"celery-job-{uuid.uuid4().hex[:12]}"
    input_path = settings.BATCH_DIR / f"{job_id}_input.csv"

    contents = await file.read()
    input_path.write_bytes(contents)

    try:
        df = pd.read_csv(input_path)
    except Exception as exc:
        input_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=f"Invalid CSV file: {exc}") from exc

    total_rows = len(df)
    if total_rows == 0:
        input_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Uploaded CSV contains 0 rows.")
    if total_rows > MAX_BATCH_ROWS:
        input_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"Batch size {total_rows} exceeds maximum limit of {MAX_BATCH_ROWS} records.",
        )

    created_at = datetime.now(timezone.utc)
    job = BatchScoringJob(
        job_id=job_id,
        status="QUEUED",
        filename=file.filename,
        total_records=total_rows,
        input_path=str(input_path),
        created_at=created_at,
    )
    db.add(job)
    db.commit()

    # Dispatch to Celery if Redis broker is reachable within 250ms; otherwise use FastAPI BackgroundTasks
    dispatched_to_celery = False
    try:
        import socket
        from urllib.parse import urlparse

        parsed = urlparse(settings.CELERY_BROKER_URL)
        host = parsed.hostname or "localhost"
        port = parsed.port or 6379
        with socket.create_connection((host, port), timeout=0.25):
            process_batch_scoring.delay(job_id, threshold)
            dispatched_to_celery = True
    except Exception:  # noqa: BLE001
        dispatched_to_celery = False

    if not dispatched_to_celery:
        background_tasks.add_task(execute_batch_scoring, job_id, threshold)

    return BatchJobResponse(
        job_id=job_id,
        status="QUEUED",
        total_records_detected=total_rows,
        created_at=created_at.isoformat(),
        poll_url=f"{settings.API_V1_PREFIX}/batch-predict/{job_id}",
    )


@router.get("/batch-predict/{job_id}", response_model=BatchJobStatusResponse, tags=["Batch Inference"])
def get_batch_job_status(job_id: str, db: Session = Depends(get_db)) -> BatchJobStatusResponse:
    """Poll the status and distribution summary of an asynchronous batch scoring job."""
    job = db.query(BatchScoringJob).filter(BatchScoringJob.job_id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail=f"Batch job '{job_id}' not found.")

    progress = 100.0 if job.status == "COMPLETED" else (
        round((job.processed_records / job.total_records) * 100.0, 1) if job.total_records > 0 else 0.0
    )
    download_url = (
        f"{settings.API_V1_PREFIX}/batch-predict/{job_id}/download"
        if job.status == "COMPLETED" and job.output_path
        else None
    )

    return BatchJobStatusResponse(
        job_id=job.job_id,
        status=job.status,
        filename=job.filename,
        total_records=job.total_records,
        processed_records=job.processed_records,
        progress_pct=progress,
        high_intent_count=job.high_intent_count,
        medium_intent_count=job.medium_intent_count,
        low_intent_count=job.low_intent_count,
        mean_probability=job.mean_probability,
        histogram=json.loads(job.histogram_json or "[]"),
        download_url=download_url,
        error_message=job.error_message or None,
        created_at=job.created_at.isoformat(),
        completed_at=job.completed_at.isoformat() if job.completed_at else None,
    )


@router.get("/batch-predict/{job_id}/download", tags=["Batch Inference"])
def download_batch_results(job_id: str, db: Session = Depends(get_db)) -> FileResponse:
    """Download the scored CSV output for a completed batch job."""
    job = db.query(BatchScoringJob).filter(BatchScoringJob.job_id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail=f"Batch job '{job_id}' not found.")
    if job.status != "COMPLETED" or not job.output_path or not Path(job.output_path).exists():
        raise HTTPException(status_code=400, detail="Batch job results are not yet available.")

    return FileResponse(
        path=job.output_path,
        media_type="text/csv",
        filename=f"scored_{job.filename}",
    )
