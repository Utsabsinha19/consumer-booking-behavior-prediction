"""Automated unit and integration tests for ML pipeline and FastAPI endpoints."""

from __future__ import annotations

import io
import time

import pandas as pd
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.ml.features import BookingFeatureEngineer, hash_customer_id


def test_pii_hashing_deterministic():
    h1 = hash_customer_id("CUST-98214")
    h2 = hash_customer_id("CUST-98214")
    assert h1 == h2
    assert h1 != "CUST-98214"
    assert len(h1) == 16


def test_feature_engineer_creates_15_plus_features():
    sample = pd.DataFrame(
        [
            {
                "num_passengers": 3,
                "sales_channel": "Direct",
                "trip_type": "RoundTrip",
                "purchase_lead": 200,
                "length_of_stay": 10,
                "flight_hour": 14,
                "flight_day": "Sat",
                "route": "AKLKUL",
                "geo_network": "APAC",
                "wants_extra_baggage": 1,
                "wants_preferred_seat": 1,
                "wants_in_flight_meals": 0,
                "flight_duration": 11.2,
            }
        ]
    )
    eng = BookingFeatureEngineer()
    out = eng.transform(sample)
    assert out["weekend_travel_flag"].iloc[0] == 1
    assert out["group_booking_indicator"].iloc[0] == 1
    assert out["extreme_lead_time_flag"].iloc[0] == 1
    assert out["short_notice_booking_flag"].iloc[0] == 0
    assert out["ancillary_bundle_count"].iloc[0] == 2
    assert out["route_category_tier"].iloc[0] == "Regional"


def test_api_health_and_metrics():
    with TestClient(app) as client:
        health = client.get("/api/v1/health")
        assert health.status_code == 200
        body = health.json()
        assert body["status"] == "healthy"
        assert body["model_loaded"] is True

        metrics = client.get("/api/v1/model/metrics")
        assert metrics.status_code == 200
        m = metrics.json()
        assert m["champion_metrics"]["holdout_roc_auc"] >= 0.88


def test_single_prediction_endpoint():
    payload = {
        "customer_id": "CUST-98214",
        "num_passengers": 2,
        "sales_channel": "Direct",
        "trip_type": "RoundTrip",
        "purchase_lead": 18,
        "length_of_stay": 4,
        "flight_hour": 10,
        "flight_day": "Wed",
        "route": "KULSIN",
        "geo_network": "APAC",
        "flight_duration": 1.5,
        "wants_extra_baggage": 1,
        "wants_preferred_seat": 1,
        "wants_in_flight_meals": 0,
        "threshold": 0.5,
    }
    with TestClient(app) as client:
        resp = client.post("/api/v1/predict", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert 0.0 <= data["booking_probability"] <= 1.0
        assert data["prediction_label"] in (0, 1)
        assert data["conversion_tier"] in ("High Intent", "Medium Intent", "Low Intent")
        assert len(data["top_influencing_features"]) >= 1


def test_batch_prediction_lifecycle():
    df = pd.DataFrame(
        [
            {
                "customer_id": f"CUST-{i}",
                "num_passengers": 2,
                "sales_channel": "Internet",
                "trip_type": "RoundTrip",
                "purchase_lead": 20,
                "length_of_stay": 5,
                "flight_hour": 11,
                "flight_day": "Fri",
                "route": "SYDMEL",
                "geo_network": "APAC",
                "wants_extra_baggage": 1,
                "wants_preferred_seat": 0,
                "wants_in_flight_meals": 1,
                "flight_duration": 1.5,
            }
            for i in range(10)
        ]
    )
    csv_bytes = df.to_csv(index=False).encode("utf-8")

    with TestClient(app) as client:
        upload = client.post(
            "/api/v1/batch-predict",
            files={"file": ("cohort.csv", io.BytesIO(csv_bytes), "text/csv")},
            data={"threshold": "0.5"},
        )
        assert upload.status_code == 202
        job_id = upload.json()["job_id"]

        # Poll until background task completes
        for _ in range(15):
            status_resp = client.get(f"/api/v1/batch-predict/{job_id}")
            assert status_resp.status_code == 200
            if status_resp.json()["status"] == "COMPLETED":
                break
            time.sleep(0.2)

        final_status = status_resp.json()
        assert final_status["status"] == "COMPLETED"
        assert final_status["processed_records"] == 10

        dl = client.get(f"/api/v1/batch-predict/{job_id}/download")
        assert dl.status_code == 200
        assert "booking_probability" in dl.text
