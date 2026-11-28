# Model Evaluation and Governance Compliance Report

**Model Version**: `v1.0.0-xgb`  
**Evaluation Date**: 2026-11-28  
**Dataset**: 50,000 raw airline booking records (`49,980` clean records after quarantining 20 invalid negative-duration rows)

## 1. Benchmark Performance Summary

| Model Architecture | 5-Fold CV ROC-AUC (Mean ± Std) | 20% Holdout ROC-AUC |
| :--- | :--- | :--- |
| **Logistic Regression (Baseline)** | `0.8007 ± 0.0085` | `0.8026` |
| **Random Forest (SMOTE)** | `0.8965 ± 0.0055` | `0.8930` |
| **XGBoost Tuned (Champion)** | `0.9080 ± 0.0045` | `0.9036` |

* **Target Gate Check (`ROC-AUC >= 0.88`)**: **PASSED** (`0.9036` Holdout, `0.9080` 5-Fold CV).
* **Relative Improvement Gate (`>= 12%` over baseline)**: **PASSED** (`+12.58%` over Logistic Regression baseline).
* **Holdout PR-AUC**: `0.7292`.
* **Default Threshold (0.50) Metrics**: Precision `0.7025`, Recall `0.5679`, F1 `0.6281` (`TN=8113, FP=365, FN=656, TP=862`).

## 2. Governance & Risk Controls Verification

1. **Isolated Synthetic Resampling (FR-04)**: `SMOTE(random_state=42)` is encapsulated inside `imblearn.pipeline.Pipeline` and executes strictly inside each cross-validation training fold.
2. **Pipeline Enclosure (NFR-04)**: `BookingFeatureEngineer`, `RouteFrequencyEncoder`, `SimpleImputer`, `StandardScaler`, and `OneHotEncoder` are serialized into `backend/app/ml/artifacts/booking_model_v1.joblib`.
3. **PII Minimization (NFR-05)**: `customer_id` is cryptographically hashed via SHA-256 (`hash_customer_id`) prior to persistence in `PredictionAuditLog` and processed training splits.
4. **Reproducibility (NFR-03)**: Deterministic `RANDOM_STATE = 42` is enforced across data generation, stratified train/test splitting, SMOTE synthesis, and model fitting.
