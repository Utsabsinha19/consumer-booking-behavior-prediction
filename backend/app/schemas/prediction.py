"""Pydantic v2 validation schemas matching Section 8 API & SaaS contracts."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class SinglePredictionRequest(BaseModel):
    customer_id: str = Field(..., min_length=1, max_length=128, examples=["CUST-98214"])
    num_passengers: int = Field(..., ge=1, le=9, examples=[2])
    sales_channel: Literal["Internet", "Mobile", "Direct", "Travel Agent"] = Field(
        ..., examples=["Internet"]
    )
    trip_type: Literal["RoundTrip", "OneWay", "CircleTrip"] = Field(..., examples=["RoundTrip"])
    purchase_lead: int = Field(..., ge=0, le=730, examples=[45])
    length_of_stay: int = Field(..., ge=0, le=365, examples=[7])
    flight_hour: int = Field(..., ge=0, le=23, examples=[14])
    flight_day: Literal["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] = Field(
        ..., examples=["Fri"]
    )
    route: str = Field(..., min_length=3, max_length=12, examples=["SYDDEN"])
    geo_network: str = Field(default="APAC", min_length=2, max_length=16, examples=["NA"])
    flight_duration: float = Field(..., ge=0.5, le=20.0, examples=[15.2])
    wants_extra_baggage: int = Field(..., ge=0, le=1, examples=[1])
    wants_preferred_seat: int = Field(..., ge=0, le=1, examples=[0])
    wants_in_flight_meals: int = Field(..., ge=0, le=1, examples=[1])
    threshold: float = Field(default=0.50, ge=0.05, le=0.95)


class FeatureInfluence(BaseModel):
    feature: str
    importance_weight: float
    direction: Literal["positive", "negative"]


class SinglePredictionResponse(BaseModel):
    customer_id: str
    prediction_label: int
    booking_probability: float
    conversion_tier: Literal["High Intent", "Medium Intent", "Low Intent"]
    model_version: str
    inference_timestamp: str
    inference_latency_ms: float
    top_influencing_features: list[FeatureInfluence]


class SaasSearchContext(BaseModel):
    origin_airport: str = Field(..., min_length=3, max_length=4, examples=["LHR"])
    destination_airport: str = Field(..., min_length=3, max_length=4, examples=["JFK"])
    departure_date: str = Field(..., examples=["2026-12-05T09:30:00Z"])
    return_date: str | None = Field(default=None, examples=["2026-12-12T18:00:00Z"])
    passenger_count: int = Field(..., ge=1, le=9, examples=[2])
    trip_type: Literal["round_trip", "one_way", "multi_city"] = "round_trip"
    sales_channel: Literal["mobile_app", "web", "internet", "direct", "ota"] = "mobile_app"
    geo_network: str = "EU"
    flight_duration: float = Field(default=7.5, ge=0.5, le=20.0)
    wants_extra_baggage: int = Field(default=1, ge=0, le=1)
    wants_preferred_seat: int = Field(default=0, ge=0, le=1)
    wants_in_flight_meals: int = Field(default=0, ge=0, le=1)


class SaasClientOptions(BaseModel):
    include_shap_explanations: bool = True
    decision_threshold: float = Field(default=0.65, ge=0.05, le=0.95)
    commercial_stance: Literal["HIGH_PRECISION", "BALANCED", "HIGH_RECALL"] | None = None


class FlightSearchEventRequest(BaseModel):
    tenant_id: str = Field(default="airline_default_prod", min_length=2, max_length=64)
    session_id: str = Field(..., min_length=2, max_length=64)
    customer_id: str = Field(..., min_length=1, max_length=128)
    route: str = Field(..., min_length=3, max_length=12)
    viewed_fare_usd: float | None = Field(default=None, gt=0)
    ancillary_clicks: int = Field(default=0, ge=0, le=50)


class FlightSearchEventResponse(BaseModel):
    status: str
    tenant_id: str
    session_id: str
    customer_id_hash: str
    hydrated_features: dict


class SaasScoreRequest(BaseModel):
    tenant_id: str = Field(default="airline_default_prod", min_length=2, max_length=64)
    session_id: str = Field(..., min_length=2, max_length=64, examples=["sess_89f4b1e2a9"])
    customer_id: str = Field(..., min_length=1, max_length=128, examples=["cust_anon_55102"])
    search_context: SaasSearchContext
    client_options: SaasClientOptions = Field(default_factory=SaasClientOptions)


class ShapContribution(BaseModel):
    feature_name: str
    value: float
    shap_value: float
    impact: Literal["INCREASES_PROBABILITY", "DECREASES_PROBABILITY"]


class SaasScoreResponse(BaseModel):
    prediction_id: str
    tenant_id: str
    session_id: str
    timestamp: str
    latency_ms: float
    result: dict
    feature_snapshot: dict
    explainability: dict


class CampaignRuleCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=128)
    min_probability: float = Field(default=0.40, ge=0.0, le=1.0)
    max_probability: float = Field(default=0.80, ge=0.0, le=1.0)
    route_category: str = Field(default="ANY", max_length=64)
    action_type: str = Field(..., min_length=2, max_length=64)
    webhook_url: str = Field(default="", max_length=512)


class CampaignRuleResponse(BaseModel):
    id: int
    tenant_id: str
    name: str
    min_probability: float
    max_probability: float
    route_category: str
    action_type: str
    webhook_url: str
    is_active: bool
    created_at: str


class BatchJobResponse(BaseModel):
    job_id: str
    status: str
    total_records_detected: int
    created_at: str
    poll_url: str


class HistogramBin(BaseModel):
    bucket: str
    count: int


class BatchJobStatusResponse(BaseModel):
    job_id: str
    status: str
    filename: str
    total_records: int
    processed_records: int
    progress_pct: float
    high_intent_count: int
    medium_intent_count: int
    low_intent_count: int
    mean_probability: float
    histogram: list[HistogramBin]
    download_url: str | None = None
    error_message: str | None = None
    created_at: str
    completed_at: str | None = None


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_version: str
