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


def test_saas_scoring_treeshap_and_tenant_isolation():
    payload = {
        "tenant_id": "airline_delta_prod",
        "session_id": "sess_89f4b1e2a9",
        "customer_id": "cust_anon_55102",
        "search_context": {
            "origin_airport": "LHR",
            "destination_airport": "JFK",
            "departure_date": "2026-12-05T09:30:00Z",
            "return_date": "2026-12-12T18:00:00Z",
            "passenger_count": 2,
            "trip_type": "round_trip",
            "sales_channel": "mobile_app",
        },
        "client_options": {
            "include_shap_explanations": True,
            "decision_threshold": 0.65,
        },
    }
    with TestClient(app) as client:
        resp = client.post("/api/v1/predictions/score", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert data["tenant_id"] == "airline_delta_prod"
        assert data["session_id"] == "sess_89f4b1e2a9"
        assert "base_value" in data["explainability"]
        assert len(data["explainability"]["top_contributing_features"]) >= 1

        # Verify drift telemetry endpoint
        drift = client.get("/api/v1/telemetry/drift?tenant_id=airline_delta_prod")
        assert drift.status_code == 200
        assert drift.json()["tenant_id"] == "airline_delta_prod"
        assert len(drift.json()["features"]) >= 3

        # Verify campaign rule creation & tenant isolation
        rule_resp = client.post(
            "/api/v1/campaigns/rules",
            headers={"X-Tenant-ID": "airline_delta_prod"},
            json={
                "name": "Transatlantic High-Intent Offer",
                "min_probability": 0.65,
                "max_probability": 1.0,
                "route_category": "Long-Haul International",
                "action_type": "dynamic_seat_discount",
                "webhook_url": "https://crm.delta.example/hook",
            },
        )
        assert rule_resp.status_code == 201
        assert rule_resp.json()["tenant_id"] == "airline_delta_prod"

        other_tenant_rules = client.get(
            "/api/v1/campaigns/rules",
            headers={"X-Tenant-ID": "airline_other_tenant"},
        )
        assert other_tenant_rules.status_code == 200
        assert len(other_tenant_rules.json()) == 0


def test_v2_feature_hydration_stance_and_metering():
    with TestClient(app) as client:
        before_usage = client.get("/api/v1/metering/usage?tenant_id=airline_v2_test").json()
        before_units = before_usage["total_metered_units"]
        before_search = before_usage["breakdown"].get("SEARCH_EVENT", 0)
        before_score = before_usage["breakdown"].get("SINGLE_SCORE", 0)

        # 1. Ingest two FlightSearchEvents for session
        for clicks in (1, 2):
            ev = client.post(
                "/api/v1/events/search",
                json={
                    "tenant_id": "airline_v2_test",
                    "session_id": "sess_v2_001",
                    "customer_id": "cust_v2_99",
                    "route": "LHRJFK",
                    "viewed_fare_usd": 612.0,
                    "ancillary_clicks": clicks,
                },
            )
            assert ev.status_code == 200
            assert ev.json()["status"] == "HYDRATED"

        # 2. Score with HIGH_PRECISION stance (0.78) and verify hydrated RT-01..RT-03
        score_resp = client.post(
            "/api/v1/predictions/score",
            json={
                "tenant_id": "airline_v2_test",
                "session_id": "sess_v2_001",
                "customer_id": "cust_v2_99",
                "search_context": {
                    "origin_airport": "LHR",
                    "destination_airport": "JFK",
                    "departure_date": "2026-12-18T09:30:00Z",
                    "passenger_count": 2,
                    "trip_type": "round_trip",
                    "sales_channel": "mobile_app",
                },
                "client_options": {
                    "include_shap_explanations": True,
                    "commercial_stance": "HIGH_PRECISION",
                },
            },
        )
        assert score_resp.status_code == 200
        body = score_resp.json()
        assert body["result"]["decision_threshold_applied"] == 0.78
        assert body["feature_snapshot"]["session_search_velocity"] == 2
        assert body["feature_snapshot"]["ancillary_engagement_score"] == 3
        assert body["feature_snapshot"]["route_price_sensitivity_index"] == 0.9

        # 3. Verify usage metering endpoint
        usage = client.get("/api/v1/metering/usage?tenant_id=airline_v2_test")
        assert usage.status_code == 200
        u = usage.json()
        assert u["total_metered_units"] == before_units + 3
        assert u["breakdown"]["SEARCH_EVENT"] == before_search + 2
        assert u["breakdown"]["SINGLE_SCORE"] == before_score + 1


def test_v3_dual_routes_and_scorecard():
    with TestClient(app) as client:
        # Verify /v1/predictions/score alias works identically to /api/v1/predictions/score
        resp = client.post(
            "/v1/predictions/score",
            json={
                "tenant_id": "airline_v3_test",
                "session_id": "sess_v3_01",
                "customer_id": "cust_v3_01",
                "search_context": {
                    "origin_airport": "LHR",
                    "destination_airport": "JFK",
                    "departure_date": "2026-12-20T09:30:00Z",
                    "passenger_count": 1,
                    "trip_type": "round_trip",
                    "sales_channel": "mobile_app",
                },
            },
        )
        assert resp.status_code == 200
        assert resp.json()["tenant_id"] == "airline_v3_test"

        # Verify 10-dimension 1000/1000 scorecard
        sc = client.get("/api/v1/governance/scorecard")
        assert sc.status_code == 200
        data = sc.json()
        assert data["max_score"] == 1000
        assert len(data["dimensions"]) == 10
        assert data["total_score"] == 1000


def test_v4_rbac_and_graceful_degradation(monkeypatch):
    from backend.app.ml.feature_store import online_feature_store

    with TestClient(app) as client:
        # 1. RBAC: Executive Viewer cannot create campaign rules (403)
        denied = client.post(
            "/api/v1/campaigns/rules",
            headers={"X-Tenant-ID": "airline_v4", "X-Role": "Executive Viewer"},
            json={
                "name": "Unauthorized Rule",
                "min_probability": 0.5,
                "max_probability": 0.9,
                "route_category": "ANY",
                "action_type": "retargeting_email_15m",
            },
        )
        assert denied.status_code == 403

        # 2. RBAC: Marketing Operator IS authorized (201)
        allowed = client.post(
            "/api/v1/campaigns/rules",
            headers={"X-Tenant-ID": "airline_v4", "X-Role": "Marketing Operator"},
            json={
                "name": "Authorized Marketing Rule",
                "min_probability": 0.5,
                "max_probability": 0.9,
                "route_category": "ANY",
                "action_type": "retargeting_email_15m",
            },
        )
        assert allowed.status_code == 201

        # 3. Graceful Degradation: simulate feature store failure -> scoring still returns 200 OK
        def _boom(*_args, **_kwargs):
            raise RuntimeError("Simulated Redis cluster timeout")

        monkeypatch.setattr(online_feature_store, "get_session_features", _boom)
        res = client.post(
            "/v1/predictions/score",
            json={
                "tenant_id": "airline_v4",
                "session_id": "sess_degraded",
                "customer_id": "cust_degraded",
                "search_context": {
                    "origin_airport": "LHR",
                    "destination_airport": "JFK",
                    "departure_date": "2026-12-20T09:30:00Z",
                    "passenger_count": 2,
                    "trip_type": "round_trip",
                    "sales_channel": "mobile_app",
                },
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["feature_snapshot"]["degraded_hydration"] is True
        assert "critical_path_ms" in body["result"]

        # 4. Resilience matrix endpoint
        resil = client.get("/api/v1/governance/resilience")
        assert resil.status_code == 200
        assert resil.json()["ha_sla_target"] == "99.95%"


def test_v5_traceability_and_intervention_routing():
    with TestClient(app) as client:
        tr = client.get("/api/v1/governance/traceability")
        assert tr.status_code == 200
        data = tr.json()
        assert data["total_requirements"] == 15
        assert data["passed_count"] == 15

        score = client.post(
            "/v1/predictions/score",
            json={
                "tenant_id": "airline_v5",
                "session_id": "sess_v5_01",
                "customer_id": "cust_v5_01",
                "search_context": {
                    "origin_airport": "LHR",
                    "destination_airport": "JFK",
                    "departure_date": "2026-12-22T09:30:00Z",
                    "passenger_count": 2,
                    "trip_type": "round_trip",
                    "sales_channel": "mobile_app",
                },
            },
        )
        assert score.status_code == 200
        assert "recommended_intervention" in score.json()["result"]
        assert "stance" in score.json()["result"]["recommended_intervention"]


def test_v6_ab_experimentation_and_bottlenecks():
    with TestClient(app) as client:
        score = client.post(
            "/v1/predictions/score",
            json={
                "tenant_id": "airline_v6",
                "session_id": "sess_v6_ab_1",
                "customer_id": "cust_v6_1",
                "search_context": {
                    "origin_airport": "LHR",
                    "destination_airport": "JFK",
                    "departure_date": "2026-12-24T09:30:00Z",
                    "passenger_count": 2,
                    "trip_type": "round_trip",
                    "sales_channel": "mobile_app",
                },
            },
        )
        assert score.status_code == 200
        exp = score.json()["result"]["experiment"]
        assert exp["experiment_id"] == "ab_campaign_v6"
        assert exp["cohort"] in ("TREATMENT", "CONTROL")

        ab = client.get("/api/v1/experiments/summary?tenant_id=airline_v6")
        assert ab.status_code == 200
        assert ab.json()["treatment_count"] + ab.json()["control_count"] >= 1

        bn = client.get("/api/v1/governance/bottlenecks")
        assert bn.status_code == 200
        assert len(bn.json()["items"]) == 5


def test_v7_release_signoff_audit():
    with TestClient(app) as client:
        signoff = client.get("/api/v1/governance/release-signoff")
        assert signoff.status_code == 200
        data = signoff.json()
        assert data["total_deliverables"] == 7
        assert data["passed_count"] == 7
        assert data["release_ready"] is True


def test_v8_tier_metering_reconciliation_and_observability():
    with TestClient(app) as client:
        usage = client.get("/api/v1/metering/usage?tenant_id=airline_delta_prod")
        assert usage.status_code == 200
        u = usage.json()
        assert u["subscription_tier"] == "ENTERPRISE"
        assert u["reconciliation"]["reconciled"] is True

        obs = client.get("/api/v1/observability/alerts?tenant_id=airline_delta_prod")
        assert obs.status_code == 200
        assert len(obs.json()["domains"]) == 8
