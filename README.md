# Consumer Booking Behavior Prediction System

Enterprise machine learning and commercial decision intelligence platform engineered to predict airline flight booking completion in real time and at batch scale.

## Architecture Overview

- **ML Core (`backend/app/ml/`)**: End-to-end Scikit-learn & `imbalanced-learn` pipeline over 50,000 booking records, featuring 15+ domain-engineered behavioral features, fold-isolated SMOTE class balancing (`4:1` ratio), and Stratified 5-Fold `GridSearchCV` optimization with XGBoost.
- **Backend API (`backend/app/`)**: FastAPI + Pydantic v2 + SQLAlchemy 2.0 + Celery/Redis asynchronous batch scoring (`POST /api/v1/predict`, `POST /api/v1/batch-predict`, `GET /api/v1/model/metrics`).
- **Frontend Console (`frontend/`)**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts, TanStack Query v5, React Hook Form + Zod.
- **Jupyter Analytical Suite (`notebooks/`)**: Five executed notebooks covering EDA, preprocessing, feature engineering, model training, and SHAP/ROC-AUC evaluation.

## Quickstart (Local Development)

### 1. Train & Verify ML Pipeline
```bash
pip install -r backend/requirements.txt
python -m backend.app.ml.train_pipeline
```

### 2. Run FastAPI Backend
```bash
uvicorn backend.app.main:app --reload --port 8000
```
OpenAPI docs: `http://localhost:8000/docs`

### 3. Run Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
Dashboard: `http://localhost:3000`

### 4. Run Automated Tests
```bash
pytest backend/tests -v
```

## Containerized Deployment (Docker Compose)

```bash
docker compose up --build
```
Services exposed:
- Frontend Dashboard: `http://localhost:3000`
- FastAPI Backend: `http://localhost:8000`
- PostgreSQL 16: `localhost:5432`
- Redis 7: `localhost:6379`
