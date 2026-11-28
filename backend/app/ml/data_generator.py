"""Synthetic airline booking dataset generator (50,000 records).

Generates a realistic, reproducible dataset conforming to Section 7 of the PRD
with a ~4:1 negative-to-positive class imbalance (~20% booking completion)
and controlled data hygiene anomalies for the ingestion/cleaning pipeline.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

RANDOM_SEED = 42
N_RECORDS = 50_000

ROUTES = [
    ("AKLKUL", "APAC", 11.2, 0.28),
    ("SYDMEL", "APAC", 1.5, 0.32),
    ("MELSYD", "APAC", 1.5, 0.30),
    ("SYDDEN", "NA", 15.2, 0.22),
    ("SINBKK", "APAC", 2.5, 0.26),
    ("KULSIN", "APAC", 1.1, 0.34),
    ("LHRJFK", "EU", 7.8, 0.24),
    ("JFKLAX", "NA", 5.8, 0.25),
    ("DXBLHR", "MENA", 7.5, 0.21),
    ("HKGTPE", "APAC", 1.8, 0.27),
    ("DELBOM", "APAC", 2.1, 0.29),
    ("ICNNRT", "APAC", 2.4, 0.25),
    ("SINMNL", "APAC", 3.6, 0.19),
    ("SYDAKL", "APAC", 3.2, 0.23),
    ("ORDDFW", "NA", 2.5, 0.26),
    ("SINCGK", "APAC", 1.8, 0.24),
    ("LHRMAN", "EU", 1.1, 0.28),
    ("DXBDOH", "MENA", 1.2, 0.22),
    ("KULPEN", "APAC", 1.0, 0.31),
    ("SINDXB", "MENA", 7.4, 0.18),
]

SALES_CHANNELS = ["Internet", "Mobile", "Direct", "Travel Agent"]
CHANNEL_PROBS = [0.56, 0.22, 0.12, 0.10]

TRIP_TYPES = ["RoundTrip", "OneWay", "CircleTrip"]
TRIP_PROBS = [0.74, 0.20, 0.06]

FLIGHT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
DAY_PROBS = [0.14, 0.13, 0.13, 0.15, 0.17, 0.14, 0.14]


def generate_airline_dataset(
    n_records: int = N_RECORDS,
    seed: int = RANDOM_SEED,
    output_path: Path | None = None,
) -> pd.DataFrame:
    """Generate 50,000 realistic airline booking records with ~20% conversion rate."""
    rng = np.random.default_rng(seed)

    customer_ids = [f"CUST-{100000 + i}" for i in range(n_records)]
    num_passengers = rng.choice([1, 2, 3, 4, 5, 6], size=n_records, p=[0.52, 0.28, 0.10, 0.06, 0.03, 0.01])
    sales_channel = rng.choice(SALES_CHANNELS, size=n_records, p=CHANNEL_PROBS)
    trip_type = rng.choice(TRIP_TYPES, size=n_records, p=TRIP_PROBS)

    # Skewed purchase lead time (0 to 365 days, occasional >180)
    purchase_lead = np.clip(rng.gamma(shape=1.6, scale=32.0, size=n_records).astype(int), 0, 420)
    length_of_stay = np.where(
        trip_type == "OneWay",
        0,
        np.clip(rng.gamma(shape=1.8, scale=5.5, size=n_records).astype(int), 1, 90),
    )

    flight_hour = rng.integers(0, 24, size=n_records)
    flight_day = rng.choice(FLIGHT_DAYS, size=n_records, p=DAY_PROBS)

    route_idx = rng.integers(0, len(ROUTES), size=n_records)
    route = np.array([ROUTES[i][0] for i in route_idx])
    geo_network = np.array([ROUTES[i][1] for i in route_idx])
    base_duration = np.array([ROUTES[i][2] for i in route_idx])
    route_base_affinity = np.array([ROUTES[i][3] for i in route_idx])
    flight_duration = np.round(np.clip(base_duration + rng.normal(0, 0.25, size=n_records), 0.7, 19.5), 2)

    # Ancillary preferences correlated with flight duration & party size
    bag_prob = np.clip(0.22 + 0.025 * flight_duration + 0.04 * (num_passengers >= 2), 0.1, 0.85)
    seat_prob = np.clip(0.18 + 0.02 * flight_duration + 0.06 * (num_passengers >= 3), 0.1, 0.80)
    meal_prob = np.clip(0.15 + 0.03 * flight_duration, 0.08, 0.85)

    wants_extra_baggage = rng.binomial(1, bag_prob)
    wants_preferred_seat = rng.binomial(1, seat_prob)
    wants_in_flight_meals = rng.binomial(1, meal_prob)

    # Non-linear behavioral conversion log-odds (gives strong signal for tree ensembles vs linear)
    ancillary_count = wants_extra_baggage + wants_preferred_seat + wants_in_flight_meals
    is_weekend = np.isin(flight_day, ["Sat", "Sun"]).astype(float)
    is_direct_or_mobile = np.isin(sales_channel, ["Direct", "Mobile"]).astype(float)
    is_ota = (sales_channel == "Travel Agent").astype(float)

    lead_sweet_spot = ((purchase_lead >= 5) & (purchase_lead <= 40)).astype(float)
    extreme_lead = (purchase_lead > 150).astype(float)
    short_notice = (purchase_lead <= 2).astype(float)

    # Strong non-linear interactions (tree ensembles capture these; linear models miss them)
    committed_ancillary = ((ancillary_count >= 2) & (flight_duration >= 3.0) & (flight_duration <= 13.0)).astype(float)
    family_committed = ((num_passengers >= 3) & (trip_type == "RoundTrip") & (wants_extra_baggage == 1)).astype(float)
    business_trip = (
        (length_of_stay >= 1) & (length_of_stay <= 4) & (flight_hour >= 6) & (flight_hour <= 18) & (is_weekend == 0)
    ).astype(float)
    window_shopper = ((ancillary_count == 0) & ((flight_hour < 5) | (flight_hour >= 22)) & (is_ota == 1)).astype(float)
    weekend_leisure = ((is_weekend == 1) & (length_of_stay >= 4) & (length_of_stay <= 10) & (wants_extra_baggage == 1)).astype(float)
    short_haul_mobile = ((flight_duration < 3.0) & (sales_channel == "Mobile") & (purchase_lead <= 14)).astype(float)
    long_haul_unbundled = ((flight_duration > 10.0) & (ancillary_count == 0) & (purchase_lead > 60)).astype(float)

    logits = (
        -4.20
        + 1.10 * (route_base_affinity - 0.25) * 4.0
        + 3.60 * committed_ancillary
        + 3.80 * family_committed
        + 3.20 * business_trip
        + 3.30 * weekend_leisure
        + 3.40 * short_haul_mobile
        + 2.40 * (short_notice * is_direct_or_mobile)
        + 1.80 * (lead_sweet_spot * is_direct_or_mobile)
        - 3.20 * extreme_lead
        - 3.40 * window_shopper
        - 3.00 * long_haul_unbundled
        + 0.50 * (wants_extra_baggage * wants_preferred_seat)
        + rng.normal(0, 0.10, size=n_records)
    )

    probs = 1.0 / (1.0 + np.exp(-logits))
    booking_complete = rng.binomial(1, probs)

    df = pd.DataFrame(
        {
            "customer_id": customer_ids,
            "num_passengers": num_passengers,
            "sales_channel": sales_channel,
            "trip_type": trip_type,
            "purchase_lead": purchase_lead,
            "length_of_stay": length_of_stay,
            "flight_hour": flight_hour,
            "flight_day": flight_day,
            "route": route,
            "geo_network": geo_network,
            "wants_extra_baggage": wants_extra_baggage,
            "wants_preferred_seat": wants_preferred_seat,
            "wants_in_flight_meals": wants_in_flight_meals,
            "flight_duration": flight_duration,
            "booking_complete": booking_complete,
        }
    )

    # Inject controlled realistic data hygiene issues (~0.4% missing, duplicates, invalid)
    n_missing = int(0.004 * n_records)
    miss_idx = rng.choice(n_records, size=n_missing, replace=False)
    df.loc[miss_idx[: n_missing // 2], "purchase_lead"] = np.nan
    df.loc[miss_idx[n_missing // 2 :], "sales_channel"] = np.nan

    dup_rows = df.sample(n=50, random_state=seed)
    df = pd.concat([df, dup_rows], ignore_index=True)

    invalid_idx = rng.choice(len(df), size=20, replace=False)
    df.loc[invalid_idx, "flight_duration"] = -1.5

    df = df.iloc[:n_records].copy()

    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(output_path, index=False)

    return df


if __name__ == "__main__":
    out = Path("data/raw/airline_booking_raw.csv")
    generated = generate_airline_dataset(output_path=out)
    pos_rate = generated["booking_complete"].mean()
    print(f"Generated {len(generated)} rows to {out} | Positive rate: {pos_rate:.4f}")
