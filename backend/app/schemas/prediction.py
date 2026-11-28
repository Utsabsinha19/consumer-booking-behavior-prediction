"""Pydantic v2 validation schemas matching Section 8 API contracts."""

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
