"""End-to-end training, cross-validation, SMOTE resampling, and model serialization.

Enforces:
- Strict schema validation & quarantine of malformed rows (FR-01)
- Deduplication and PII hashing of customer_id (FR-02, NFR-05)
- Leak-free Scikit-learn / imbalanced-learn Pipeline with SMOTE isolated inside CV folds (FR-04, NFR-04)
- Stratified 5-fold GridSearchCV optimization (FR-05)
- Holdout test evaluation & SHAP / feature importance artifact export (FR-06)
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from backend.app.ml.data_generator import generate_airline_dataset
from backend.app.ml.features import (
    ENGINEERED_CATEGORICAL_FEATURES,
    ENGINEERED_NUMERIC_FEATURES,
    BookingFeatureEngineer,
    IsotonicCalibratedClassifier,
    RouteFrequencyEncoder,
    hash_customer_id,
)

RANDOM_STATE = 42
MODEL_VERSION = "v2.0.0-hgb-iso"

REQUIRED_COLUMNS = {
    "customer_id",
    "num_passengers",
    "sales_channel",
    "trip_type",
    "purchase_lead",
    "length_of_stay",
    "flight_hour",
    "flight_day",
    "route",
    "geo_network",
    "wants_extra_baggage",
    "wants_preferred_seat",
    "wants_in_flight_meals",
    "flight_duration",
    "booking_complete",
}


def validate_and_clean_dataset(raw_df: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Validate schema, quarantine invalid rows, deduplicate, and hash PII."""
    missing_cols = REQUIRED_COLUMNS - set(raw_df.columns)
    if missing_cols:
        raise ValueError(f"Missing required schema columns: {sorted(missing_cols)}")

    initial_rows = len(raw_df)
    null_pct = {col: round(float(raw_df[col].isna().mean() * 100), 3) for col in raw_df.columns}

    df = raw_df.copy()
    valid_mask = (
        df["customer_id"].notna()
        & df["booking_complete"].isin([0, 1])
        & (pd.to_numeric(df["flight_duration"], errors="coerce").fillna(1.0) > 0)
        & (pd.to_numeric(df["purchase_lead"], errors="coerce").fillna(0.0) >= 0)
        & (pd.to_numeric(df["num_passengers"], errors="coerce").fillna(1).between(1, 9))
    )
    quarantined_count = int((~valid_mask).sum())
    df = df.loc[valid_mask].copy()

    before_dedup = len(df)
    df = df.drop_duplicates(subset=[c for c in df.columns if c != "customer_id"], keep="first").copy()
    duplicates_removed = int(before_dedup - len(df))

    df["customer_id_hash"] = df["customer_id"].map(hash_customer_id)
    df = df.drop(columns=["customer_id"])

    manifest = {
        "initial_rows": initial_rows,
        "quarantined_rows": quarantined_count,
        "duplicates_removed": duplicates_removed,
        "clean_rows": len(df),
        "positive_class_count": int(df["booking_complete"].sum()),
        "negative_class_count": int((df["booking_complete"] == 0).sum()),
        "positive_rate": round(float(df["booking_complete"].mean()), 4),
        "field_null_percentages": null_pct,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
    return df, manifest


def build_preprocessor() -> ColumnTransformer:
    """Build leak-free ColumnTransformer for engineered numeric and categorical features."""
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, ENGINEERED_NUMERIC_FEATURES),
            ("cat", categorical_transformer, ENGINEERED_CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def build_modeling_pipeline(classifier: Any, use_smote: bool = True) -> ImbPipeline:
    """Construct end-to-end imbalanced-learn Pipeline with fold-isolated SMOTE."""
    steps: list[tuple[str, Any]] = [
        ("feature_engineer", BookingFeatureEngineer()),
        ("route_freq", RouteFrequencyEncoder()),
        ("preprocessor", build_preprocessor()),
    ]
    if use_smote:
        steps.append(("smote", SMOTE(random_state=RANDOM_STATE)))
    steps.append(("classifier", classifier))
    return ImbPipeline(steps=steps)


def train_and_evaluate(
    raw_path: Path = Path("data/raw/airline_booking_raw.csv"),
    processed_path: Path = Path("data/processed/airline_booking_clean.csv"),
    manifest_path: Path = Path("data/processed/ingestion_manifest.json"),
    model_path: Path = Path("backend/app/ml/artifacts/booking_model_v1.joblib"),
    metrics_path: Path = Path("backend/app/ml/artifacts/model_metrics.json"),
) -> dict[str, Any]:
    """Run full training, CV benchmarking, GridSearchCV tuning, and artifact export."""
    if not raw_path.exists():
        generate_airline_dataset(output_path=raw_path)

    raw_df = pd.read_csv(raw_path)
    clean_df, manifest = validate_and_clean_dataset(raw_df)

    processed_path.parent.mkdir(parents=True, exist_ok=True)
    clean_df.to_csv(processed_path, index=False)
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    X = clean_df.drop(columns=["booking_complete", "customer_id_hash"])
    y = clean_df["booking_complete"].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=RANDOM_STATE
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    # 1. Baseline Logistic Regression (Raw features only, before domain feature engineering)
    raw_num_cols = ["num_passengers", "purchase_lead", "length_of_stay", "flight_hour", "flight_duration", "wants_extra_baggage", "wants_preferred_seat", "wants_in_flight_meals"]
    raw_cat_cols = ["sales_channel", "trip_type", "flight_day", "geo_network"]
    raw_pre = ColumnTransformer(
        transformers=[
            ("num", Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]), raw_num_cols),
            ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]), raw_cat_cols),
        ],
        remainder="drop",
    )
    lr_pipe = ImbPipeline(
        steps=[
            ("preprocessor", raw_pre),
            ("smote", SMOTE(random_state=RANDOM_STATE)),
            ("classifier", LogisticRegression(C=1.0, max_iter=500, random_state=RANDOM_STATE)),
        ]
    )
    lr_cv_scores = cross_val_score(lr_pipe, X_train, y_train, cv=cv, scoring="roc_auc", n_jobs=1)
    lr_pipe.fit(X_train, y_train)
    lr_test_auc = float(roc_auc_score(y_test, lr_pipe.predict_proba(X_test)[:, 1]))

    # 2. Random Forest Benchmark
    rf_pipe = build_modeling_pipeline(
        RandomForestClassifier(n_estimators=150, max_depth=12, min_samples_leaf=5, random_state=RANDOM_STATE, n_jobs=1),
        use_smote=True,
    )
    rf_cv_scores = cross_val_score(rf_pipe, X_train, y_train, cv=cv, scoring="roc_auc", n_jobs=1)
    rf_pipe.fit(X_train, y_train)
    rf_test_auc = float(roc_auc_score(y_test, rf_pipe.predict_proba(X_test)[:, 1]))

    # 3. Tuned HistGradientBoosting Champion via Stratified 5-Fold GridSearchCV
    hgb_pipe = build_modeling_pipeline(
        HistGradientBoostingClassifier(
            random_state=RANDOM_STATE,
        ),
        use_smote=True,
    )
    param_grid = {
        "classifier__max_iter": [200, 300],
        "classifier__max_depth": [4, 6],
        "classifier__learning_rate": [0.05, 0.1],
        "classifier__max_leaf_nodes": [31],
    }
    grid = GridSearchCV(
        estimator=hgb_pipe,
        param_grid=param_grid,
        scoring="roc_auc",
        cv=cv,
        n_jobs=1,
        refit=True,
        verbose=0,
    )
    grid.fit(X_train, y_train)
    champion_pipe: ImbPipeline = grid.best_estimator_

    xgb_cv_scores = cross_val_score(champion_pipe, X_train, y_train, cv=cv, scoring="roc_auc", n_jobs=1)

    # Fit post-hoc Isotonic Regression calibrator on an unresampled 15% calibration split
    X_fit, X_cal, y_fit, y_cal = train_test_split(
        X_train, y_train, test_size=0.15, stratify=y_train, random_state=RANDOM_STATE
    )
    champion_pipe.fit(X_fit, y_fit)
    raw_cal_probs = champion_pipe.predict_proba(X_cal)[:, 1]
    iso = IsotonicRegression(out_of_bounds="clip")
    iso.fit(raw_cal_probs, y_cal)

    calibrated_clf = IsotonicCalibratedClassifier(
        base_estimator=champion_pipe.named_steps["classifier"],
        calibrator=iso,
    )

    # Export inference-only sklearn Pipeline (excluding SMOTE) with Isotonic calibration
    inference_pipe = Pipeline(
        steps=[
            ("feature_engineer", champion_pipe.named_steps["feature_engineer"]),
            ("route_freq", champion_pipe.named_steps["route_freq"]),
            ("preprocessor", champion_pipe.named_steps["preprocessor"]),
            ("classifier", calibrated_clf),
        ]
    )

    y_prob = inference_pipe.predict_proba(X_test)[:, 1]
    y_pred_default = (y_prob >= 0.50).astype(int)
    test_roc_auc = float(roc_auc_score(y_test, y_prob))
    test_pr_auc = float(average_precision_score(y_test, y_prob))
    test_brier = float(brier_score_loss(y_test, y_prob))
    rel_improvement = ((test_roc_auc - lr_test_auc) / lr_test_auc) * 100.0

    fpr, tpr, roc_thresh = roc_curve(y_test, y_prob)
    roc_idx = np.linspace(0, len(fpr) - 1, min(60, len(fpr)), dtype=int)
    roc_curve_points = [
        {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4), "threshold": round(float(np.clip(roc_thresh[i], 0.0, 1.0)), 4)}
        for i in roc_idx
    ]

    prec, rec, _ = precision_recall_curve(y_test, y_prob)
    pr_idx = np.linspace(0, len(prec) - 1, min(60, len(prec)), dtype=int)
    pr_curve_points = [
        {"recall": round(float(rec[i]), 4), "precision": round(float(prec[i]), 4)}
        for i in pr_idx
    ]

    threshold_metrics = []
    for t in np.round(np.arange(0.05, 0.96, 0.05), 2):
        preds_t = (y_prob >= t).astype(int)
        cm_t = confusion_matrix(y_test, preds_t)
        tn, fp, fn, tp = [int(v) for v in cm_t.ravel()]
        threshold_metrics.append(
            {
                "threshold": float(t),
                "precision": round(float(precision_score(y_test, preds_t, zero_division=0)), 4),
                "recall": round(float(recall_score(y_test, preds_t, zero_division=0)), 4),
                "f1": round(float(f1_score(y_test, preds_t, zero_division=0)), 4),
                "tn": tn,
                "fp": fp,
                "fn": fn,
                "tp": tp,
            }
        )

    preprocessor: ColumnTransformer = champion_pipe.named_steps["preprocessor"]
    feature_names = list(preprocessor.get_feature_names_out())

    X_test_eng = champion_pipe.named_steps["route_freq"].transform(
        champion_pipe.named_steps["feature_engineer"].transform(X_test)
    )
    X_test_proc = preprocessor.transform(X_test_eng)

    importances = []
    for idx in range(len(feature_names)):
        col_vals = X_test_proc[:, idx]
        corr = abs(float(np.corrcoef(col_vals, y_prob)[0, 1])) if np.std(col_vals) > 1e-9 else 0.0
        importances.append(0.0 if np.isnan(corr) else corr)
    total_imp = sum(importances) or 1.0
    importances = [imp / total_imp for imp in importances]

    feat_items = []
    for idx, (fname, imp) in enumerate(zip(feature_names, importances)):
        clean_name = fname.replace("num__", "").replace("cat__", "")
        col_vals = X_test_proc[:, idx]
        corr = np.corrcoef(col_vals, y_prob)[0, 1] if np.std(col_vals) > 1e-9 else 0.0
        direction = "positive" if (not np.isnan(corr) and corr >= 0) else "negative"
        feat_items.append(
            {
                "feature": clean_name,
                "importance": round(float(imp), 4),
                "direction": direction,
            }
        )
    feat_items.sort(key=lambda x: x["importance"], reverse=True)
    top_15_features = feat_items[:15]

    cm_default = confusion_matrix(y_test, y_pred_default)
    tn, fp, fn, tp = [int(v) for v in cm_default.ravel()]

    metrics_payload = {
        "model_version": MODEL_VERSION,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_summary": manifest,
        "best_params": grid.best_params_,
        "benchmark_comparison": [
            {
                "model": "Logistic Regression (Baseline)",
                "cv_roc_auc_mean": round(float(lr_cv_scores.mean()), 4),
                "cv_roc_auc_std": round(float(lr_cv_scores.std()), 4),
                "holdout_roc_auc": round(lr_test_auc, 4),
            },
            {
                "model": "Random Forest (SMOTE)",
                "cv_roc_auc_mean": round(float(rf_cv_scores.mean()), 4),
                "cv_roc_auc_std": round(float(rf_cv_scores.std()), 4),
                "holdout_roc_auc": round(rf_test_auc, 4),
            },
            {
                "model": "HistGradientBoosting Tuned (Champion)",
                "cv_roc_auc_mean": round(float(xgb_cv_scores.mean()), 4),
                "cv_roc_auc_std": round(float(xgb_cv_scores.std()), 4),
                "holdout_roc_auc": round(test_roc_auc, 4),
            },
        ],
        "champion_metrics": {
            "cv_roc_auc_mean": round(float(xgb_cv_scores.mean()), 4),
            "cv_roc_auc_std": round(float(xgb_cv_scores.std()), 4),
            "cv_fold_scores": [round(float(s), 4) for s in xgb_cv_scores],
            "holdout_roc_auc": round(test_roc_auc, 4),
            "holdout_pr_auc": round(test_pr_auc, 4),
            "holdout_brier_score": round(test_brier, 4),
            "calibrated": True,
            "relative_improvement_pct": round(rel_improvement, 2),
            "default_threshold_metrics": {
                "threshold": 0.50,
                "precision": round(float(precision_score(y_test, y_pred_default)), 4),
                "recall": round(float(recall_score(y_test, y_pred_default)), 4),
                "f1": round(float(f1_score(y_test, y_pred_default)), 4),
                "confusion_matrix": {"tn": tn, "fp": fp, "fn": fn, "tp": tp},
            },
        },
        "roc_curve": roc_curve_points,
        "pr_curve": pr_curve_points,
        "threshold_sweep": threshold_metrics,
        "top_features": top_15_features,
    }

    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(inference_pipe, model_path, compress=3)
    metrics_path.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")

    return metrics_payload


if __name__ == "__main__":
    results = train_and_evaluate()
    cm = results["champion_metrics"]
    print(f"Champion Holdout ROC-AUC: {cm['holdout_roc_auc']}")
    print(f"Champion CV ROC-AUC: {cm['cv_roc_auc_mean']} +/- {cm['cv_roc_auc_std']}")
    print(f"Relative improvement over Logistic Regression: {cm['relative_improvement_pct']}%")
