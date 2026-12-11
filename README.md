# AeroIntent Intelligence — Consumer Booking Behavior Prediction SaaS

Enterprise multi-tenant airline booking conversion prediction, TreeSHAP explainability, real-time SSE intent radar, batch cohort scoring, and commercial campaign governance.

## Architecture
- **Frontend (`frontend/`)**: Next.js 14 (App Router), Tailwind CSS, Three.js interactive 3D route globe, Recharts, TanStack Query, and global multi-tenant JWT workspace state.
- **Backend (`backend/`)**: FastAPI, scikit-learn / Gradient Boosted Classifier, TreeSHAP attribution, SQLAlchemy 2.0, HS256 JWT authentication, SHA-256 scoped API keys, and PostgreSQL Row-Level Security (`backend/app/db/rls_migration.sql`).
- **Deployment (`vercel.json`)**: Multi-service Vercel deployment routing `/api/(.*)` to `backend` and `/(.*)` to `frontend`.

## Key SaaS Capabilities
- **Authentication & RBAC (`/login`)**: Signed HS256 JWT sessions (`POST /api/v1/auth/login`), 6-role RBAC enforcement, and global airline workspace switcher.
- **3D Overview & Executive Report (`/`)**: Interactive 3D aviation intent globe, Quick-Start onboarding bar, ROC/PR curves, JSON export, and print-ready PDF summary.
- **Scenario Simulator (`/simulator`)**: Real-time single-session scoring with gauge and SHAP driver breakdown.
- **Live Radar (`/radar`)**: Server-Sent Events (SSE) real-time conversion waterfall and drift anomaly warnings.
- **Batch Scoring (`/batch`)**: One-click sample cohort CSV download, async scoring up to 50,000 rows, and scored CSV export.
- **Governance & Audit (`/governance`)**: PSI/KS drift monitoring, campaign rule deployment, HMAC-signed webhook dry-run tester, and searchable Prediction Audit Log Explorer with CSV export.
- **Workspace Settings & API Keys (`/settings`)**: Monthly quota progress bar, `aero_live_...` API key generation/revocation, and `cURL`/`Python`/`TypeScript` SDK snippets.
- **Architecture & Client Handoff (`/docs`)**: Live API contract and deployment checklist.

## Production Environment Variables (Vercel)
For permanent multi-tenant persistence across serverless cold starts:
1. `DATABASE_URL`: Managed PostgreSQL connection string (e.g., Neon or Supabase).
2. `JWT_SECRET`: Strong random secret for signing HS256 workspace session tokens.
3. Run `backend/app/db/rls_migration.sql` on your PostgreSQL database to enable Row-Level Security across all tenant tables.

## Local Development
```bash
# Backend
python -m uvicorn backend.app.main:app --reload --port 8001

# Frontend
cd frontend && npm install && npm run dev
```

## Verification
```bash
python -m pytest backend/tests/test_api_and_ml.py -q
cd frontend && npm run build
```
