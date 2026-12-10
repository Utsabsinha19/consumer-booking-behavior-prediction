"""Domain-specific feature engineering and preprocessing transformers.

All transformers are leak-free and compatible with Scikit-learn Pipelines.
"""

from __future__ import annotations

import hashlib
import os
from typing import Iterable

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, ClassifierMixin, TransformerMixin
from sklearn.isotonic import IsotonicRegression

# Route tier lookup sets (IATA origin-destination pairs)
DOMESTIC_ROUTES = {
    "SYDMEL", "MELSYD", "SYDBNE", "BNESYD", "AKLWLG", "WLGGAKL",
    "KULPEN", "PENKUL", "JFKLAX", "LAXJFK", "ORDDFW", "DFWORD",
    "LHRMAN", "MANLHR", "SINCGK", "CGKSIN",
}
REGIONAL_ROUTES = {
    "AKLKUL", "KULAKL", "SINBKK", "BKKSIN", "HKGTPE", "TPEHKG",
    "DELBOM", "BOMDEL", "SYDAKL", "AKLSYD", "KULSIN", "SINKUL",
    "ICNNRT", "NRTICN", "DXBDOH", "DOHDXB", "SINMNL", "MNLSIN",
}
BUSINESS_HUB_DESTINATIONS = {"SIN", "LHR", "JFK", "NRT", "HKG", "SYD", "DXB", "ORD", "ICN", "MEL"}
VFR_DESTINATIONS = {"MNL", "DEL", "CGK", "BOM", "BKK", "PEN", "KUL"}

CHANNEL_MAP = {
    "Internet": "Direct Web",
    "Direct": "Direct Web",
    "Mobile": "Mobile App",
    "Travel Agent": "OTA",
}

TRIP_MAP = {
    "RoundTrip": "Round-Trip",
    "OneWay": "One-Way",
    "CircleTrip": "Multi-City",
}

WEEKEND_DAYS = {"Sat", "Sun"}

RAW_INPUT_COLUMNS = [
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
]

ENGINEERED_NUMERIC_FEATURES = [
    "purchase_lead_time_days",
    "passenger_volume_count",
    "length_of_stay",
    "flight_hour",
    "flight_duration",
    "wants_extra_baggage",
    "wants_preferred_seat",
    "wants_in_flight_meals",
    "weekend_travel_flag",
    "group_booking_indicator",
    "extreme_lead_time_flag",
    "short_notice_booking_flag",
    "passenger_to_duration_ratio",
    "ancillary_bundle_count",
    "flight_hour_sin",
    "flight_hour_cos",
    "route_frequency_encoded",
]

ENGINEERED_CATEGORICAL_FEATURES = [
    "route_category_tier",
    "booking_channel_type",
    "trip_itinerary_type",
    "flight_duration_bracket",
    "advance_booking_window",
    "destination_market_type",
    "departure_daypart_window",
    "travel_seasonality_index",
    "geo_network",
    "flight_day",
]


def hash_customer_id(customer_id: str) -> str:
    """Cryptographically hash customer_id using salted SHA-256 for PII minimization."""
    salt = os.getenv("PII_HASH_SALT", "aero_intent_v2_salt")
    salted = f"{salt}:{str(customer_id).strip()}".encode("utf-8")
    return hashlib.sha256(salted).hexdigest()[:16]


def _classify_route_tier(route: str) -> str:
    code = str(route).upper().strip()
    if code in DOMESTIC_ROUTES:
        return "Domestic"
    if code in REGIONAL_ROUTES:
        return "Regional"
    return "Long-Haul International"


def _classify_destination_market(route: str) -> str:
    code = str(route).upper().strip()
    dest = code[3:6] if len(code) >= 6 else "UNK"
    if dest in BUSINESS_HUB_DESTINATIONS:
        return "Business Hub"
    if dest in VFR_DESTINATIONS:
        return "VFR"
    return "Leisure"


def _classify_duration_bracket(hours: float) -> str:
    if hours < 3.0:
        return "Short"
    if hours <= 6.0:
        return "Medium"
    return "Long"


def _classify_advance_window(lead_days: float) -> str:
    if lead_days < 3:
        return "Last-Minute"
    if lead_days <= 30:
        return "Standard"
    return "Early Planner"


def _classify_daypart(hour: float) -> str:
    h = int(hour) % 24
    if 5 <= h < 12:
        return "Morning"
    if 12 <= h < 17:
        return "Afternoon"
    if 17 <= h < 21:
        return "Evening"
    return "Night"


def _classify_seasonality(lead_days: float, stay_days: float, is_weekend: int) -> str:
    if stay_days >= 14 or (is_weekend == 1 and lead_days >= 45):
        return "Peak Holiday"
    if stay_days >= 5 or is_weekend == 1:
        return "Shoulder"
    return "Low Season"


class BookingFeatureEngineer(BaseEstimator, TransformerMixin):
    """Derives 15+ domain-specific behavioral and temporal features from raw booking records."""

    def fit(self, X: pd.DataFrame, y: Iterable | None = None) -> "BookingFeatureEngineer":
        """Stateless row-level feature derivation; no fitting required."""
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        """Transform raw booking attributes into engineered behavioral features."""
        df = X.copy()

        # Coerce numeric defaults safely for inference robustness
        num_passengers = pd.to_numeric(df.get("num_passengers", 1), errors="coerce").fillna(1).clip(1, 9)
        purchase_lead = pd.to_numeric(df.get("purchase_lead", 30), errors="coerce").fillna(30).clip(0, 730)
        length_of_stay = pd.to_numeric(df.get("length_of_stay", 5), errors="coerce").fillna(5).clip(0, 365)
        flight_hour = pd.to_numeric(df.get("flight_hour", 12), errors="coerce").fillna(12).clip(0, 23)
        flight_duration = pd.to_numeric(df.get("flight_duration", 5.0), errors="coerce").fillna(5.0).clip(0.5, 20.0)
        extra_bag = pd.to_numeric(df.get("wants_extra_baggage", 0), errors="coerce").fillna(0).clip(0, 1)
        pref_seat = pd.to_numeric(df.get("wants_preferred_seat", 0), errors="coerce").fillna(0).clip(0, 1)
        meals = pd.to_numeric(df.get("wants_in_flight_meals", 0), errors="coerce").fillna(0).clip(0, 1)

        flight_day = df.get("flight_day", pd.Series("Mon", index=df.index)).fillna("Mon").astype(str)
        sales_channel = df.get("sales_channel", pd.Series("Internet", index=df.index)).fillna("Internet").astype(str)
        trip_type = df.get("trip_type", pd.Series("RoundTrip", index=df.index)).fillna("RoundTrip").astype(str)
        route = df.get("route", pd.Series("UNKNOWN", index=df.index)).fillna("UNKNOWN").astype(str)
        geo_network = df.get("geo_network", pd.Series("APAC", index=df.index)).fillna("APAC").astype(str)

        out = pd.DataFrame(index=df.index)
        # FE-01 .. FE-15
        out["purchase_lead_time_days"] = purchase_lead.astype(float)
        out["passenger_volume_count"] = num_passengers.astype(float)
        out["route_category_tier"] = route.map(_classify_route_tier)
        out["weekend_travel_flag"] = flight_day.isin(WEEKEND_DAYS).astype(int)
        out["booking_channel_type"] = sales_channel.map(lambda c: CHANNEL_MAP.get(c, "Direct Web"))
        out["trip_itinerary_type"] = trip_type.map(lambda t: TRIP_MAP.get(t, "Round-Trip"))
        out["flight_duration_bracket"] = flight_duration.map(_classify_duration_bracket)
        out["advance_booking_window"] = purchase_lead.map(_classify_advance_window)
        out["group_booking_indicator"] = (num_passengers >= 3).astype(int)
        out["destination_market_type"] = route.map(_classify_destination_market)
        out["departure_daypart_window"] = flight_hour.map(_classify_daypart)
        out["travel_seasonality_index"] = [
            _classify_seasonality(ld, st, wk)
            for ld, st, wk in zip(purchase_lead, length_of_stay, out["weekend_travel_flag"])
        ]
        out["extreme_lead_time_flag"] = (purchase_lead > 180).astype(int)
        out["short_notice_booking_flag"] = (purchase_lead <= 2).astype(int)
        out["passenger_to_duration_ratio"] = (num_passengers / flight_duration.clip(lower=0.5)).astype(float)

        # Supporting numerical & cyclical features
        out["length_of_stay"] = length_of_stay.astype(float)
        out["flight_hour"] = flight_hour.astype(float)
        out["flight_duration"] = flight_duration.astype(float)
        out["wants_extra_baggage"] = extra_bag.astype(int)
        out["wants_preferred_seat"] = pref_seat.astype(int)
        out["wants_in_flight_meals"] = meals.astype(int)
        out["ancillary_bundle_count"] = (extra_bag + pref_seat + meals).astype(int)
        out["flight_hour_sin"] = np.sin(2.0 * np.pi * flight_hour / 24.0)
        out["flight_hour_cos"] = np.cos(2.0 * np.pi * flight_hour / 24.0)

        out["route"] = route
        out["geo_network"] = geo_network
        out["flight_day"] = flight_day
        return out


class RouteFrequencyEncoder(BaseEstimator, TransformerMixin):
    """Frequency-encodes high-cardinality route strings strictly on training data."""

    def __init__(self, column: str = "route", output_column: str = "route_frequency_encoded") -> None:
        self.column = column
        self.output_column = output_column
        self.freq_map_: dict[str, float] = {}
        self.default_freq_: float = 0.0

    def fit(self, X: pd.DataFrame, y: Iterable | None = None) -> "RouteFrequencyEncoder":
        """Learn normalized route frequencies from training split only."""
        series = X[self.column].fillna("UNKNOWN").astype(str)
        counts = series.value_counts(normalize=True)
        self.freq_map_ = counts.to_dict()
        self.default_freq_ = float(1.0 / max(len(series), 1))
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        """Map route codes to learned training frequencies and drop raw route string."""
        df = X.copy()
        series = df[self.column].fillna("UNKNOWN").astype(str)
        df[self.output_column] = series.map(self.freq_map_).fillna(self.default_freq_).astype(float)
        return df.drop(columns=[self.column])


class IsotonicCalibratedClassifier(BaseEstimator, ClassifierMixin):
    """Wraps a fitted classifier with post-hoc Isotonic Regression calibration."""

    def __init__(self, base_estimator: BaseEstimator, calibrator: IsotonicRegression) -> None:
        self.base_estimator = base_estimator
        self.calibrator = calibrator
        self.classes_ = np.array([0, 1])

    def fit(self, X: np.ndarray, y: Iterable | None = None) -> "IsotonicCalibratedClassifier":
        return self

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        raw_probs = self.base_estimator.predict_proba(X)[:, 1]
        cal_probs = np.clip(self.calibrator.predict(raw_probs), 0.0, 1.0)
        return np.column_stack([1.0 - cal_probs, cal_probs])

    def predict(self, X: np.ndarray) -> np.ndarray:
        return (self.predict_proba(X)[:, 1] >= 0.50).astype(int)
