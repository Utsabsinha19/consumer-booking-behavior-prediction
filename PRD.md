# Product Requirements Document (PRD): Consumer Booking Behavior Prediction System

## 1. Document Overview and Executive Summary

The Consumer Booking Behavior Prediction System is an enterprise machine learning and commercial decision intelligence platform engineered to predict flight booking completion for airline passengers. Commercial airlines capture extensive search, browsing, and reservation interaction data; however, only a fraction of customer sessions culminate in a confirmed ticket purchase. Recognizing and quantifying conversion likelihood in real time allows airline commercial organizations to allocate marketing capital efficiently, personalize promotional interventions, and optimize flight inventory revenue.

The core predictive engine leverages an end-to-end supervised machine learning pipeline trained across 50,000 historical booking records. The system mitigates severe class imbalance (a 4:1 negative-to-positive ratio) using Synthetic Minority Over-sampling Technique (SMOTE), extracts more than 15 domain-specific predictive features, and systematically optimizes model parameters using stratified cross-validation and grid search. The benchmark predictive performance achieves a cross-validated Area Under the Receiver Operating Characteristic (ROC-AUC) score of 0.88, delivering a 12% relative improvement over established baseline benchmarks. 

To operationalize these machine learning models beyond experimental notebooks, this document defines the full product architecture, coupling the Scikit-learn and imbalanced-learn modeling pipeline with an asynchronous, high-throughput FastAPI backend and a responsive, data-dense Next.js and TypeScript frontend dashboard.

| Metadata Attribute | Specification Details |
| :--- | :--- |
| **Product Name** | Consumer Booking Behavior Prediction System |
| **Document Version** | 1.0 (Production Blueprint) |
| **Domain** | Commercial Aviation / Travel Analytics / Predictive Intelligence |
| **Primary Objective** | Predict flight booking completion probability from behavioral and journey signals |
| **Benchmark Target** | ROC-AUC >= 0.88 with cross-validated stability across 50,000 records |
| **Release Horizon** | Production Release v1.0 |

---

## 2. Business Context and Problem Statement

Airline reservation systems and direct-to-consumer digital channels operate in high-volume, low-margin commercial environments where customer acquisition costs represent a significant operational expense. While prospective passengers frequently query routes, compare cabin classes, and initiate booking flows, standard transactional reporting systems only provide retrospective visibility into completed transactions. Consequently, traditional commercial operations suffer from several acute operational bottlenecks:

*   **Inefficient Marketing Resource Allocation**: Customer acquisition and retargeting budgets are expended indiscriminately across visitors with negligible conversion intent, depressing return on ad spend.
*   **Delayed Identification of High-Intent Customers**: Revenue management and sales teams lack real-time scoring mechanisms to prioritize prospective passengers who display strong intent but require targeted friction reduction.
*   **Obscured Behavioral Dynamics**: Aggregate conversion statistics fail to unpack how purchase lead time, flight duration categories, travel party size, and channel selection interact to influence final purchase decisions.
*   **Rigid Promotional Discounting**: Blanket fare sales and discount vouchers dilute ticket yields because promotions cannot be selectively offered to price-sensitive undecided travelers versus high-probability converters.
*   **Forecasting and Conversion Volatility**: Route planners and commercial analysts struggle to forecast short-term booking velocity when relying solely on historical passenger load factors.

The Consumer Booking Behavior Prediction System addresses these systemic friction points by translating customer demographic attributes, search journey parameters, and flight characteristics into a calibrated conversion probability score. This score enables programmatic segmentation, targeted CRM interventions, and dynamic marketing optimization.

---

## 3. Target Stakeholders and User Personas

The platform serves five core stakeholder groups across commercial, technical, and operational functions. The table below delineates their operational responsibilities, platform interaction workflows, and expected business benefits.

| Stakeholder Persona | Operational Role & Responsibilities | Key System Touchpoints | Expected Business Value |
| :--- | :--- | :--- | :--- |
| **Airline Marketing Teams** | Manages digital campaigns, retargeting budgets, and email promotional workflows | Campaign segmentation console, bulk audience scoring, export feeds | Significant reduction in customer acquisition cost and improved conversion rates |
| **Revenue Management Analysts** | Evaluates route booking velocity, passenger demand elasticity, and cabin yields | Route-level conversion analytics, demand forecasting views | Enhanced yield optimization and timely fare adjustments on soft routes |
| **Commercial Strategy Leaders** | Allocates capital across marketing channels and establishes conversion targets | High-level KPI dashboards, aggregate intent trends, benchmark reports | Data-driven decision-making grounded in validated behavioral metrics |
| **Data Scientists & MLOps** | Maintains model pipelines, oversees retraining cycles, and validates data drift | Model registry, experiment tracking, feature importance diagnostics | Scalable pipeline governance with reproducible training workflows |
| **Full-Stack & Integration Engineers** | Integrates scoring endpoints with digital booking engines and CRM platforms | REST API endpoints, OpenAPI documentation, webhook listeners | Standardized microservice contracts and reliable sub-second latency |

---

## 4. End-to-End System Architecture and Technology Stack

The platform is architected as a modular, decoupled system comprising a high-performance machine learning pipeline, an asynchronous Python backend, a type-safe modern frontend application, and a containerized infrastructure layer. This separation of concerns ensures that compute-heavy model inference and asynchronous batch scoring do not contend with client-facing dashboard rendering.

### 4.1 Backend Architecture and Technology Stack

The backend service is engineered in Python 3.12 to ensure seamless native interoperability with scientific computing libraries while maximizing API throughput and developer productivity.

*   **API Framework (FastAPI)**: FastAPI delivers high-performance asynchronous request handling powered by Starlette and Uvicorn. Its native integration with Pydantic v2 enforces strict schema validation for every incoming prediction payload, providing automatic OpenAPI (Swagger) documentation and high throughput.
*   **Asynchronous Task Queue (Celery & Redis)**: Batch scoring of 50,000 historical customer records is resource-intensive and cannot run synchronously within an HTTP request cycle. Celery workers, backed by an in-memory Redis message broker, execute distributed background jobs, updating task status and writing scored results to persistent storage.
*   **Persistence & Data Layer (PostgreSQL & SQLAlchemy v2)**: PostgreSQL serves as the primary relational store, tracking prediction audit logs, batch processing job records, model metadata versions, and user authentication state. SQLAlchemy 2.0 provides an asynchronous Object-Relational Mapping (ORM) interface with connection pooling.
*   **Model Serving Engine (Joblib & Scikit-learn Pipelines)**: Serialized model artifacts and fitted preprocessing pipelines are persisted via Joblib. The serving engine loads immutable pipelines into memory upon worker startup, executing single-record probability scoring in under 25 milliseconds.
*   **Containerization (Docker & Docker Compose)**: All backend services, workers, and databases are containerized with multi-stage Docker builds to guarantee runtime parity across local development and production environments.

### 4.2 Frontend Architecture and Technology Stack

The frontend is built as a single-page, server-accelerated web application optimized for analytical depth, responsiveness, and ergonomic data visualization.

*   **Core Framework (Next.js 14 & React 18)**: Next.js App Router provides server-side rendering for administrative shells and client-side interactivity for exploratory data analytics, leveraging TypeScript across all modules to eliminate interface drift.
*   **Design System & UI Components (Tailwind CSS & shadcn/ui)**: The visual interface is constructed using Tailwind CSS utility classes and headless Radix UI primitives through shadcn/ui. This architecture guarantees strict accessibility compliance (WCAG 2.1 AA), keyboard navigation, and theme consistency without heavy bundle overhead.
*   **Data Visualization & Charting (Tremor & Recharts)**: Tremor and Recharts deliver composable, responsive visualization components tailored for analytical intelligence. Key components include ROC-AUC curves, precision-recall trade-off plots, confusion matrix heatmaps, feature importance charts, and calibrated probability gauge meters.
*   **State Management & Data Synchronization (TanStack Query v5)**: TanStack Query manages asynchronous server state, background refetching, client-side caching, and optimistic UI updates for prediction jobs, preventing unnecessary network roundtrips.
*   **Form Management & Client Validation (React Hook Form & Zod)**: The single-customer prediction simulator uses React Hook Form coupled with Zod schemas mirrored directly from backend Pydantic models, guaranteeing zero schema mismatch across the network boundary.

### 4.3 Technology Stack Synthesis Matrix

The table below summarizes the designated technology choices across each layer of the technical architecture, outlining the strategic operational justification for each selection.

| Architectural Layer | Selected Technology | Version / Standard | Operational Justification |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js (React) | v14.x / React 18 | High-performance App Router architecture, server-side caching, and strict type safety |
| **Frontend Language** | TypeScript | v5.x | End-to-end interface integrity matching backend schemas and eliminating runtime null errors |
| **UI Components & Styling** | Tailwind CSS & shadcn/ui | v3.4 / Radix UI | Component-level composability, lightweight footprint, and enterprise design consistency |
| **Analytical Visualization** | Tremor & Recharts | v3.x | Tailored for metric dashboards, interactive ROC curves, and dynamic prediction gauges |
| **Frontend State Sync** | TanStack Query | v5.x | Automatic caching, stale-while-revalidate policies, and resilient polling for Celery jobs |
| **Backend API Engine** | FastAPI | v0.111+ | Native asynchronous execution, automated OpenAPI documentation, and sub-millisecond overhead |
| **Backend Runtime** | Python | 3.12 | Optimized scientific computing runtime with enhanced error tracebacks and performance gains |
| **Data Validation & Parsing**| Pydantic | v2.x | High-speed Rust-backed data validation and serialized schema serialization |
| **Task Queue & Broker** | Celery & Redis | Celery 5.4 / Redis 7 | Reliable asynchronous orchestration for large-scale tabular batch scoring (50k+ rows) |
| **Primary Relational DB** | PostgreSQL | v16 | ACID-compliant persistence for prediction audit trails, user access, and model runs |
| **Machine Learning Core** | Scikit-learn & SMOTE | Scikit-learn 1.5+ / Imblearn | Industry-standard modeling primitives, GridSearchCV optimization, and class balancing |
| **Model Serialization** | Joblib | v1.4+ | Efficient numerical array persistence and rapid pipeline deserialization |

---

## 5. Functional Requirements

### FR-01: Data Ingestion and Schema Validation
The system must ingest historical and streaming airline reservation datasets formatted as comma-separated values (CSV) or structured JSON payloads. The ingestion engine processes an initial benchmark dataset of 50,000 records. Upon arrival, the ingestion service executes automated data hygiene verifications, rejecting malformed files and generating a structural health report.

*   Mandatory verification of expected schema columns: Customer Identifier, Passenger Count, Sales Channel, Trip Type, Purchase Lead Time, Flight Duration, Departure Origin, Arrival Destination, Route Category, and Historical Booking Outcome.
*   Detection and quarantine of malformed rows, duplicate transactions, and invalid numeric boundaries (e.g., negative flight durations or lead times).
*   Generation of ingestion manifests detailing row counts, rejected records, and field-level null percentages.

### FR-02: Data Cleaning and Preprocessing Pipeline
The preprocessing module prepares raw booking records for numerical modeling while enforcing strict boundaries to prevent data leakage. Preprocessing transformations must be encapsulated inside serializable transformer objects fitted exclusively on training splits.

*   Deduplication of identical booking attempts across identical passenger attributes.
*   Median imputation for continuous variables and modal category imputation for missing categorical attributes.
*   One-Hot Encoding for low-cardinality categorical features (e.g., Sales Channel, Trip Type) and Target/Frequency Encoding for high-cardinality route attributes.
*   Standard scaling of continuous variables (e.g., Purchase Lead Time, Flight Duration) optimized for distance-based algorithms.
*   Strict isolation of the target variable (`booking_complete`: 0 or 1) prior to any feature transformation.

### FR-03: Domain-Specific Feature Engineering
The system must engineer at least 15 predictive behavioral and temporal features from the raw booking parameters to capture nuanced booking signals. These features translate raw timestamps and routing codes into indicators of commercial purchase intent.

| Feature Identifier | Engineered Feature Name | Derivation Logic & Operational Definition |
| :--- | :--- | :--- |
| **FE-01** | `purchase_lead_time_days` | Number of elapsed calendar days between search/booking timestamp and departure date |
| **FE-02** | `passenger_volume_count` | Total count of ticketed passengers included in the reservation itinerary |
| **FE-03** | `route_category_tier` | Geographic categorization of the route (Domestic, Regional, Long-Haul International) |
| **FE-04** | `weekend_travel_flag` | Binary indicator (1 if flight departure occurs on Saturday or Sunday, else 0) |
| **FE-05** | `booking_channel_type` | Categorical classification of booking acquisition origin (Direct Web, Mobile App, OTA) |
| **FE-06** | `trip_itinerary_type` | Journey architecture indicator (One-Way, Round-Trip, Multi-City) |
| **FE-07** | `flight_duration_bracket` | Categorical duration binning (Short: <3 hrs, Medium: 3-6 hrs, Long: >6 hrs) |
| **FE-08** | `advance_booking_window` | Behavioral segment (Last-Minute: <3 days, Standard: 3-30 days, Early Planner: >30 days) |
| **FE-09** | `group_booking_indicator` | Binary flag identifying traveling parties containing 3 or more passengers |
| **FE-10** | `destination_market_type` | Classification of destination market (Leisure, Business Hub, VFR - Visiting Friends/Relatives) |
| **FE-11** | `departure_daypart_window` | Time-of-day departure band (Morning, Afternoon, Evening, Night) |
| **FE-12** | `travel_seasonality_index` | Seasonal classification of departure period (Peak Holiday, Shoulder, Low Season) |
| **FE-13** | `extreme_lead_time_flag` | Outlier indicator identifying reservations booked more than 180 days in advance |
| **FE-14** | `short_notice_booking_flag`| High-urgency indicator identifying bookings made within 48 hours of scheduled departure |
| **FE-15** | `passenger_to_duration_ratio`| Numerical interaction term dividing total passenger count by scheduled flight duration |

### FR-04: Class Imbalance Management
The historical airline dataset exhibits an approximate 4:1 class imbalance between non-converting and converting customer sessions. Standard classifiers trained on this raw distribution exhibit biased decision boundaries favoring the majority non-converting class, yielding high superficial accuracy but unacceptably low recall for actual bookings.

*   The system implements Synthetic Minority Over-sampling Technique (SMOTE) to synthetically balance minority-class instances within the multidimensional feature space.
*   **Leakage Prevention Mandate**: SMOTE must be executed exclusively inside cross-validation training folds using `imblearn.pipeline.Pipeline`. Resampling must never occur across the entire dataset prior to splitting, ensuring that validation and test sets reflect authentic, unaugmented real-world class distributions.
*   Model evaluation tracks precision, recall, and F1-score across both classes to verify that synthetic over-sampling does not inflate false positive rates.

### FR-05: Machine Learning Model Development and Optimization
The modeling engine evaluates multiple supervised classification architectures to establish optimal predictive stability, generalization, and computational efficiency.

*   **Baseline Benchmark**: Logistic Regression with L2 regularization establishes an interpretable benchmark.
*   **Ensemble Classifiers**: Random Forest and Gradient Boosted Decision Trees (XGBoost / LightGBM) capture complex non-linear feature interactions and high-order journey patterns.
*   **Hyperparameter Search**: Systematic optimization via `GridSearchCV` utilizing stratified 5-fold cross-validation. Tuned hyperparameters include tree depth, estimator counts, learning rates, subsampling ratios, and minimum split samples.
*   **Target Performance Gate**: The finalized production champion model must attain a cross-validated ROC-AUC of at least 0.88, demonstrating a 12% relative gain over the baseline logistic benchmark.

### FR-06: Model Evaluation and Performance Analytics
The platform computes a standardized suite of diagnostic classification metrics on a sequestered holdout test dataset (20% split) prior to model registry approval.

*   Receiver Operating Characteristic Area Under the Curve (ROC-AUC) as the primary ranking metric.
*   Confusion Matrix decomposition (True Positives, False Positives, True Negatives, False Negatives) tied to customizable decision threshold controls.
*   Class-specific Precision, Recall, and F1-scores evaluated across threshold increments from 0.05 to 0.95.
*   Global and local feature attribution metrics (SHAP value summaries) identifying the primary behavioral drivers of conversion probabilities.

### FR-07: Real-Time and Batch Inference Services
The backend exposes dual prediction modalities to satisfy distinct commercial operational workflows.

*   **Single-Record Inference Endpoint**: Accepts customer journey attributes via a synchronous REST POST request and returns an instantaneous conversion probability score, binary prediction label, and top contributing features in under 50 milliseconds.
*   **Batch Scoring Pipeline**: Accepts tabular uploads of up to 50,000 customer records, distributing scoring across Celery worker pools and emitting scored CSV exports alongside aggregate conversion distribution summaries.

### FR-08: Interactive Analytical Dashboard
The Next.js frontend delivers an intuitive, interactive control console for commercial stakeholders and data analysts.

*   **Model Performance Explorer**: Interactive visual plots displaying the ROC curve, Precision-Recall curve, confusion matrix heatmap, and cross-validation variance across folds.
*   **Single-Customer Scenario Simulator**: Interactive input sliders and selectors enabling marketers to adjust lead time, party size, channel, and flight duration to observe real-time probability changes.
*   **Batch Scoring & Audience Segmentation Hub**: File drag-and-drop zone with real-time job progress tracking, conversion probability distribution histograms, and downloadable scored customer lists.
*   **Feature Importance Breakdown**: Visual ranking of the top 15 predictive features with directional indicators illustrating positive and negative impacts on booking likelihood.

---

## 6. Non-Functional Requirements

To ensure enterprise-grade stability, security, and operational reliability, the system adheres to strict non-functional performance benchmarks.

| Requirement ID | Category | Operational Specification & Target Standard |
| :--- | :--- | :--- |
| **NFR-01** | **Inference Latency** | P95 latency for single-record prediction API responses must not exceed 50 milliseconds under a concurrency of 100 requests per second |
| **NFR-02** | **Batch Throughput** | The asynchronous batch processing pipeline must fully ingest, validate, score, and persist 50,000 customer records within 180 seconds |
| **NFR-03** | **Reproducibility** | All random number generators across train-test splitting, SMOTE synthesis, and model fitting must be locked with deterministic seeds |
| **NFR-04** | **Data Leakage Control** | Preprocessing encoders and scalers must strictly fit on training splits, with zero information leakage into cross-validation folds or holdout sets |
| **NFR-05** | **Security & PII** | Ingestion pipelines must sanitize passenger records, stripping or hashing personal identifiers (Customer ID) to comply with data privacy regulations |
| **NFR-06** | **System Availability** | The prediction API and Next.js frontend services must maintain 99.9% uptime during operational commercial hours |
| **NFR-07** | **Auditability & Drift** | Every prediction transaction must be recorded with model version tags, feature snapshots, and timestamped inference probabilities |

---

## 7. Data Specification and Schema Dictionary

The system operates upon structured tabular booking records. The table below outlines the input attributes, validation constraints, data formats, and handling rules required by the ingestion and modeling pipeline.

| Attribute Name | Ingestion Type | Modeling Representation | Null Handling Policy | Validation Rules & Accepted Value Ranges |
| :--- | :--- | :--- | :--- | :--- |
| `customer_id` | String | Unique Identifier (Excluded) | Mandatory (Reject row) | Alphanumeric string; hashed upon ingestion |
| `num_passengers` | Integer | Numerical Continuous | Impute with Median (1) | Integer values bounded between 1 and 9 |
| `sales_channel` | String | Categorical (One-Hot) | Impute with Mode ("Internet") | Permitted values: `Internet`, `Mobile`, `Direct`, `Travel Agent` |
| `trip_type` | String | Categorical (One-Hot) | Impute with Mode ("RoundTrip") | Permitted values: `RoundTrip`, `OneWay`, `CircleTrip` |
| `purchase_lead` | Integer | Numerical Continuous | Impute with Median | Non-negative integer; bounded between 0 and 730 days |
| `length_of_stay` | Integer | Numerical Continuous | Impute with Median | Non-negative integer; bounded between 0 and 365 days |
| `flight_hour` | Integer | Numerical Categorical | Impute with Median (12) | Integer values bounded between 0 and 23 |
| `flight_day` | String | Categorical (Ordinal/Cyclical) | Impute with Mode | Day of week: `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun` |
| `route` | String | Categorical (Frequency/Target) | Impute with "UNKNOWN" | Origin-Destination airport IATA pair (e.g., `AKLKUL`) |
| `geo_network` | String | Categorical (One-Hot) | Impute with Mode | Continental region code |
| `wants_extra_baggage`| Integer | Binary Indicator | Impute with 0 | Boolean integer: 0 or 1 |
| `wants_preferred_seat`| Integer | Binary Indicator | Impute with 0 | Boolean integer: 0 or 1 |
| `wants_in_flight_meals`| Integer | Binary Indicator | Impute with 0 | Boolean integer: 0 or 1 |
| `flight_duration` | Float | Numerical Continuous | Impute with Median | Positive floating-point hours; bounded between 0.5 and 20.0 |
| `booking_complete` | Integer | Supervised Target Label | Mandatory in Training Split | Binary classification target: 1 (Completed), 0 (Abandoned) |

---

## 8. API Specifications and Service Contracts

The FastAPI backend exposes standardized RESTful endpoints formatted in JSON. The following contracts define the request and response schemas for single-record inference and asynchronous batch scoring.

### 8.1 Single-Record Prediction Endpoint

*   **Endpoint Route**: `POST /api/v1/predict`
*   **Description**: Computes instantaneous booking probability for an individual customer booking session.
*   **Request Payload**:

```json
{
  "customer_id": "CUST-98214",
  "num_passengers": 2,
  "sales_channel": "Internet",
  "trip_type": "RoundTrip",
  "purchase_lead": 45,
  "length_of_stay": 7,
  "flight_hour": 14,
  "flight_day": "Fri",
  "route": "SYDDEN",
  "flight_duration": 15.2,
  "wants_extra_baggage": 1,
  "wants_preferred_seat": 0,
  "wants_in_flight_meals": 1
}
```

*   **Response Payload**:

```json
{
  "customer_id": "CUST-98214",
  "prediction_label": 1,
  "booking_probability": 0.824,
  "conversion_tier": "High Intent",
  "model_version": "v1.0.0-xgb",
  "inference_timestamp": "2026-11-28T11:25:00Z",
  "top_influencing_features": [
    {"feature": "purchase_lead", "importance_weight": 0.34, "direction": "positive"},
    {"feature": "wants_extra_baggage", "importance_weight": 0.21, "direction": "positive"},
    {"feature": "flight_duration", "importance_weight": -0.15, "direction": "negative"}
  ]
}
```

### 8.2 Asynchronous Batch Scoring Endpoint

*   **Endpoint Route**: `POST /api/v1/batch-predict`
*   **Description**: Ingests a CSV file of up to 50,000 records, queues a Celery background job, and returns an immediate tracking ticket.
*   **Response Payload**:

```json
{
  "job_id": "celery-job-b8f419d2-7c91",
  "status": "QUEUED",
  "total_records_detected": 50000,
  "created_at": "2026-11-28T11:25:00Z",
  "poll_url": "/api/v1/batch-predict/celery-job-b8f419d2-7c91"
}
```

---

## 9. Model Governance, Risk Management, and Validation Strategy

Deploying machine learning models in commercial aviation environments introduces operational and statistical risks that require formal mitigation protocols. The table below outlines the core risk dimensions, operational hazards, and mandatory mitigation mechanisms enforced across the platform lifecycle.

| Risk Category | Operational Hazard | Mitigation Mechanism & Governance Protocol |
| :--- | :--- | :--- |
| **Class Imbalance** | Severe bias toward non-conversion majority class | Synthetic Minority Over-sampling Technique (SMOTE) isolated strictly within CV training folds |
| **Data Leakage** | Overly optimistic offline evaluation metrics | Encapsulation of all preprocessing inside serializable Scikit-learn Pipeline objects |
| **Model Overfitting** | Poor generalization on unseen flight routes | Stratified 5-fold cross-validation and rigorous evaluation on an isolated holdout test split |
| **Concept & Data Drift**| Shifting passenger behavior and booking windows | Monthly Population Stability Index (PSI) tracking and automated retraining triggers (PSI > 0.20) |
| **Customer Privacy** | Regulatory exposure from PII storage | Immediate cryptographic hashing of Customer IDs and exclusion of PII from inference caches |

The platform enforces six core governance safeguards:

1.  **Isolated Synthetic Resampling**: To eliminate cross-fold contamination, SMOTE over-sampling is executed strictly on the internal training splits of each cross-validation fold. Validation sets remain completely unresampled to mirror real-world operational distributions.
2.  **Pipeline Enclosure**: All transformations—including median imputation, standard scaling, and categorical encoding—are wrapped in Scikit-learn Pipeline objects to prevent feature parameter bleeding into test sets.
3.  **Threshold Optimization**: While the default classification threshold is 0.50, the platform provides interactive threshold tuning to optimize for commercial marketing recall versus precision based on campaign budget constraints.
4.  **Population Stability Index (PSI) Monitoring**: Incoming inference distributions are evaluated weekly against baseline training distributions. A PSI exceeding 0.20 triggers an automated notification for dataset investigation and model retraining.
5.  **Explainability Auditing**: Global and local SHAP explanations ensure that model predictions rely on rational travel behaviors (e.g., lead time and itinerary structure) rather than spurious proxy correlations.
6.  **Secure PII Minimization**: Customer identification tokens are isolated from model matrices, ensuring that no personally identifiable information is stored in model memory or prediction log caches.

---

## 10. Project Implementation Timeline and Phasing

The project follows a disciplined 15-working-day development timeline divided across seven sequential execution phases.

| Phase Milestone | Target Schedule | Key Technical Deliverables & Activities |
| :--- | :--- | :--- |
| **Phase 1: Exploratory Data Analysis** | Days 1 - 2 | Ingestion of 50,000 records, missing value assessment, class distribution profiling |
| **Phase 2: Cleaning & Preprocessing** | Days 3 - 4 | Data deduplication, outlier audit, pipeline transformer encapsulation |
| **Phase 3: Feature Engineering** | Days 5 - 7 | Construction and validation of 15+ behavioral, temporal, and route features |
| **Phase 4: Resampling & Baseline Modeling**| Days 8 - 10 | Fold-isolated SMOTE integration, Logistic Regression, Random Forest, XGBoost |
| **Phase 5: Hyperparameter Optimization** | Days 11 - 12 | Stratified GridSearchCV execution, parameter pruning, learning rate tuning |
| **Phase 6: Evaluation & API Development** | Days 13 - 14 | Holdout test evaluation (ROC-AUC >= 0.88), FastAPI endpoints, Celery workers |
| **Phase 7: Frontend & Production Launch**| Day 15 | Next.js dashboard integration, end-to-end load testing, final technical documentation |

---

## 11. Project Directory Structure and Engineering Deliverables

The code repository is structured to maintain strict modularity between machine learning development, backend API serving, and frontend user interface components.

```
Consumer-Booking-Behavior-Prediction/
|-- data/
|   |-- raw/                             # Original 50,000 airline booking records
|   `-- processed/                       # Cleaned, encoded, and preprocessed datasets
|-- notebooks/
|   |-- 01_data_exploration.ipynb        # Exploratory data analysis and distribution checks
|   |-- 02_data_preprocessing.ipynb      # Cleaning, deduplication, and imputation tests
|   |-- 03_feature_engineering.ipynb      # Engineering and validation of 15+ features
|   |-- 04_model_training.ipynb          # SMOTE pipelines and baseline model training
|   `-- 05_model_evaluation.ipynb        # Hyperparameter tuning, ROC-AUC, and SHAP analysis
|-- backend/
|   |-- app/
|   |   |-- api/
|   |   |   |-- routes.py                # REST endpoints for single and batch predictions
|   |   |   `-- deps.py                  # API dependencies and authentication guards
|   |   |-- core/
|   |   |   |-- config.py                # Environment variables and application settings
|   |   |   `-- celery_app.py            # Celery worker configuration and Redis broker setup
|   |   |-- ml/
|   |   |   |-- pipeline.py              # Scikit-learn inference pipeline wrapper
|   |   |   |-- features.py              # Feature transformation and calculation functions
|   |   |   `-- artifacts/
|   |   |       `-- booking_model_v1.joblib # Serialized model and preprocessor
|   |   |-- schemas/
|   |   |   `-- prediction.py            # Pydantic v2 validation models
|   |   |-- tasks/
|   |   |   `-- batch_tasks.py           # Celery asynchronous batch scoring tasks
|   |   `-- main.py                      # FastAPI application entrypoint
|   |-- Dockerfile                       # Backend container definition
|   `-- requirements.txt                 # Backend Python dependencies
|-- frontend/
|   |-- src/
|   |   |-- app/
|   |   |   |-- layout.tsx               # Next.js root layout with font and theme providers
|   |   |   |-- page.tsx                 # Analytical overview and metric dashboard
|   |   |   |-- simulator/page.tsx       # Single-customer prediction simulator interface
|   |   |   `-- batch/page.tsx           # CSV drag-and-drop batch scoring console
|   |   |-- components/
|   |   |   |-- ui/                      # shadcn/ui primitive components (buttons, dialogs)
|   |   |   |-- charts/                  # Recharts & Tremor ROC curves, gauges, confusion matrix
|   |   |   `-- forms/                   # React Hook Form single-customer input forms
|   |   |-- lib/
|   |   |   |-- api-client.ts            # Axios / Fetch client targeting backend API
|   |   |   `-- utils.ts                 # Utility helpers and class mergers
|   |   `-- types/
|   |       `-- prediction.ts            # TypeScript interfaces matching backend Pydantic schemas
|   |-- package.json                     # Frontend dependencies (Next.js, Tailwind, Tremor)
|   |-- tsconfig.json                    # TypeScript compiler configuration
|   `-- tailwind.config.js               # Tailwind design system configurations
|-- docker-compose.yml                   # Multi-service composition (API, Workers, Redis, Postgres, UI)
|-- README.md                            # Comprehensive setup and deployment documentation
`-- PRD.md                               # Product Requirements Document
```

### Engineering Deliverables Checklist

The completed engineering handoff comprises the following verified artifacts:

1.  **Validated Datasets**: Raw and processed 50,000-record datasets stored in versioned storage directories.
2.  **Jupyter Analytical Suite**: Five documented notebooks covering EDA, preprocessing, feature engineering, modeling, and evaluation.
3.  **Production ML Pipeline**: Fully serialized Scikit-learn and imbalanced-learn pipeline (`booking_model_v1.joblib`) with embedded transformers.
4.  **Backend Scoring Microservice**: Asynchronous FastAPI application with Pydantic validation, Celery distributed tasks, and OpenAPI contracts.
5.  **Interactive Frontend Dashboard**: Production-ready Next.js 14 and TypeScript web console featuring Tremor and Recharts visual analytics.
6.  **Containerized Deployment Stack**: `docker-compose.yml` orchestrating API, Redis, Celery, PostgreSQL, and Next.js services.
7.  **Evaluation and Compliance Report**: Audited performance benchmark documenting cross-validated 0.88 ROC-AUC and 12% baseline improvement.
