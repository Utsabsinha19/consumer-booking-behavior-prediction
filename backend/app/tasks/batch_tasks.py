"""Asynchronous batch scoring task definitions for Celery and FastAPI fallback."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

from backend.app.core.celery_app import celery_app
from backend.app.core.config import settings
from backend.app.db.models import BatchScoringJob, SessionLocal
from backend.app.ml.pipeline import model_service


def execute_batch_scoring(job_id: str, threshold: float = 0.50) -> dict:
    """Core batch scoring logic shared by Celery worker and local background fallback."""
    db = SessionLocal()
    try:
        job = db.query(BatchScoringJob).filter(BatchScoringJob.job_id == job_id).first()
        if job is None:
            return {"job_id": job_id, "status": "NOT_FOUND"}

        job.status = "PROCESSING"
        db.commit()

        input_path = Path(job.input_path)
        df = pd.read_csv(input_path)

        # Quarantine malformed / out-of-range rows without halting valid records (Section 7.3)
        valid_mask = pd.Series(True, index=df.index)
        if "flight_duration" in df.columns:
            valid_mask &= pd.to_numeric(df["flight_duration"], errors="coerce").fillna(1.0).between(0.5, 20.0)
        if "num_passengers" in df.columns:
            valid_mask &= pd.to_numeric(df["num_passengers"], errors="coerce").fillna(1).between(1, 9)
        if "purchase_lead" in df.columns:
            valid_mask &= pd.to_numeric(df["purchase_lead"], errors="coerce").fillna(0).between(0, 730)

        clean_df = df.loc[valid_mask].copy()
        if clean_df.empty:
            raise ValueError("All rows failed schema validation and were quarantined.")

        if not model_service.is_loaded:
            model_service.load()

        scored_df = model_service.predict_batch(clean_df, threshold=threshold)

        output_path = settings.BATCH_DIR / f"{job_id}_scored.csv"
        scored_df.to_csv(output_path, index=False)

        probs = scored_df["booking_probability"].to_numpy()
        bins = np.linspace(0.0, 1.0, 11)
        counts, edges = np.histogram(probs, bins=bins)
        histogram = [
            {"bucket": f"{int(edges[i]*100)}-{int(edges[i+1]*100)}%", "count": int(counts[i])}
            for i in range(len(counts))
        ]

        tiers = scored_df["conversion_tier"].value_counts().to_dict()

        job.status = "COMPLETED"
        job.processed_records = len(scored_df)
        job.high_intent_count = int(tiers.get("High Intent", 0))
        job.medium_intent_count = int(tiers.get("Medium Intent", 0))
        job.low_intent_count = int(tiers.get("Low Intent", 0))
        job.mean_probability = round(float(probs.mean()) if len(probs) > 0 else 0.0, 4)
        job.histogram_json = json.dumps(histogram)
        job.output_path = str(output_path)
        job.completed_at = datetime.now(timezone.utc)
        db.commit()

        return {"job_id": job_id, "status": "COMPLETED", "processed_records": len(scored_df)}
    except Exception as exc:  # noqa: BLE001
        job = db.query(BatchScoringJob).filter(BatchScoringJob.job_id == job_id).first()
        if job is not None:
            job.status = "FAILED"
            job.error_message = str(exc)
            db.commit()
        return {"job_id": job_id, "status": "FAILED", "error": str(exc)}
    finally:
        db.close()


def _noop_task(fn):
    return fn


_task_decorator = (
    celery_app.task(name="process_batch_scoring")
    if celery_app is not None
    else _noop_task
)


@_task_decorator
def process_batch_scoring(job_id: str, threshold: float = 0.50) -> dict:
    """Celery task entrypoint for distributed batch scoring."""
    return execute_batch_scoring(job_id=job_id, threshold=threshold)
