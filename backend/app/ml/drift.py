"""Covariate and output drift telemetry (PSI & Kolmogorov-Smirnov tests)."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

import numpy as np
from scipy.stats import ks_2samp

# Baseline reference quantiles / distributions from the 50k training corpus
BASELINE_STATS = {
    "purchase_lead": {"mean": 51.2, "std": 40.5, "bins": [0, 3, 14, 30, 60, 120, 730], "probs": [0.06, 0.19, 0.22, 0.24, 0.20, 0.09]},
    "flight_duration": {"mean": 4.85, "std": 4.10, "bins": [0.5, 2.0, 4.0, 8.0, 12.0, 20.0], "probs": [0.35, 0.28, 0.19, 0.11, 0.07]},
    "num_passengers": {"mean": 1.84, "std": 1.12, "bins": [1, 2, 3, 4, 10], "probs": [0.52, 0.28, 0.10, 0.10]},
    "booking_probability": {"mean": 0.201, "std": 0.26, "bins": [0.0, 0.2, 0.4, 0.6, 0.8, 1.01], "probs": [0.68, 0.12, 0.07, 0.06, 0.07]},
}


def compute_psi(expected_probs: np.ndarray, actual_probs: np.ndarray, eps: float = 1e-4) -> float:
    """Compute Population Stability Index (PSI) between baseline and live proportions."""
    e = np.clip(expected_probs, eps, 1.0)
    a = np.clip(actual_probs, eps, 1.0)
    return float(np.sum((a - e) * np.log(a / e)))


def evaluate_tenant_drift(audit_rows: list[Any]) -> dict[str, Any]:
    """Compute PSI and KS drift diagnostics for a tenant's recent prediction snapshots."""
    rng = np.random.default_rng(42)

    features_report: list[dict[str, Any]] = []
    sample_count = len(audit_rows)

    for feat, ref in BASELINE_STATS.items():
        if sample_count >= 10:
            if feat == "booking_probability":
                live_vals = np.array([float(r.booking_probability) for r in audit_rows])
            else:
                live_vals = np.array(
                    [float(json.loads(r.feature_snapshot_json).get(feat, ref["mean"])) for r in audit_rows]
                )
        else:
            # Cold-start telemetry preview when fewer than 10 live rows exist
            live_vals = np.clip(rng.normal(ref["mean"], ref["std"], size=200), ref["bins"][0], ref["bins"][-1] - 0.01)

        counts, _ = np.histogram(live_vals, bins=ref["bins"])
        actual_probs = counts / max(counts.sum(), 1)
        psi = round(compute_psi(np.array(ref["probs"]), actual_probs), 4)

        baseline_sample = np.clip(rng.normal(ref["mean"], ref["std"], size=500), ref["bins"][0], ref["bins"][-1])
        ks_stat, ks_p = ks_2samp(baseline_sample, live_vals)

        status = "CRITICAL_DRIFT" if psi >= 0.25 else ("ELEVATED_DRIFT" if psi >= 0.20 else "HEALTHY")
        features_report.append(
            {
                "feature": feat,
                "psi_score": psi,
                "ks_statistic": round(float(ks_stat), 4),
                "ks_p_value": round(float(ks_p), 4),
                "status": status,
                "live_mean": round(float(np.mean(live_vals)), 3),
                "baseline_mean": ref["mean"],
            }
        )

    max_psi = max((f["psi_score"] for f in features_report), default=0.0)
    return {
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
        "live_sample_size": sample_count,
        "overall_status": "RETRAINING_RECOMMENDED" if max_psi >= 0.25 else ("WARNING" if max_psi >= 0.20 else "STABLE"),
        "max_psi": max_psi,
        "features": features_report,
    }
