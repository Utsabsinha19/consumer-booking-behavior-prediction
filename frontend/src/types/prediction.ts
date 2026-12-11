export type SalesChannel = "Internet" | "Mobile" | "Direct" | "Travel Agent";
export type TripType = "RoundTrip" | "OneWay" | "CircleTrip";
export type FlightDay = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
export type ConversionTier = "High Intent" | "Medium Intent" | "Low Intent";

export interface SinglePredictionRequest {
  customer_id: string;
  num_passengers: number;
  sales_channel: SalesChannel;
  trip_type: TripType;
  purchase_lead: number;
  length_of_stay: number;
  flight_hour: number;
  flight_day: FlightDay;
  route: string;
  geo_network: string;
  flight_duration: number;
  wants_extra_baggage: number;
  wants_preferred_seat: number;
  wants_in_flight_meals: number;
  threshold: number;
}

export interface FeatureInfluence {
  feature: string;
  importance_weight: number;
  direction: "positive" | "negative";
}

export interface SinglePredictionResponse {
  customer_id: string;
  prediction_label: number;
  booking_probability: number;
  conversion_tier: ConversionTier;
  model_version: string;
  inference_timestamp: string;
  inference_latency_ms: number;
  top_influencing_features: FeatureInfluence[];
}

export interface BatchJobResponse {
  job_id: string;
  status: string;
  total_records_detected: number;
  created_at: string;
  poll_url: string;
}

export interface HistogramBin {
  bucket: string;
  count: number;
}

export interface BatchJobStatusResponse {
  job_id: string;
  status: string;
  filename: string;
  total_records: number;
  processed_records: number;
  progress_pct: number;
  high_intent_count: number;
  medium_intent_count: number;
  low_intent_count: number;
  mean_probability: number;
  histogram: HistogramBin[];
  download_url: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface ModelMetricsResponse {
  model_version: string;
  trained_at: string;
  dataset_summary: {
    initial_rows: number;
    quarantined_rows: number;
    duplicates_removed: number;
    clean_rows: number;
    positive_class_count: number;
    negative_class_count: number;
    positive_rate: number;
  };
  benchmark_comparison: Array<{
    model: string;
    cv_roc_auc_mean: number;
    cv_roc_auc_std: number;
    holdout_roc_auc: number;
  }>;
  champion_metrics: {
    cv_roc_auc_mean: number;
    cv_roc_auc_std: number;
    cv_fold_scores: number[];
    holdout_roc_auc: number;
    holdout_pr_auc: number;
    relative_improvement_pct: number;
    default_threshold_metrics: {
      threshold: number;
      precision: number;
      recall: number;
      f1: number;
      confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
    };
  };
  roc_curve: Array<{ fpr: number; tpr: number; threshold: number }>;
  pr_curve: Array<{ recall: number; precision: number }>;
  threshold_sweep: Array<{
    threshold: number;
    precision: number;
    recall: number;
    f1: number;
    tn: number;
    fp: number;
    fn: number;
    tp: number;
  }>;
  top_features: Array<{
    feature: string;
    importance: number;
    direction: "positive" | "negative";
  }>;
}

export interface DriftFeatureMetric {
  feature: string;
  psi_score: number;
  ks_statistic: number;
  ks_p_value: number;
  status: "HEALTHY" | "ELEVATED_DRIFT" | "CRITICAL_DRIFT";
  live_mean: number;
  baseline_mean: number;
}

export interface DriftReportResponse {
  tenant_id: string;
  evaluated_at: string;
  live_sample_size: number;
  overall_status: "STABLE" | "WARNING" | "RETRAINING_RECOMMENDED";
  max_psi: number;
  features: DriftFeatureMetric[];
}

export interface CampaignRule {
  id: number;
  tenant_id: string;
  name: string;
  min_probability: number;
  max_probability: number;
  route_category: string;
  action_type: string;
  webhook_url: string;
  is_active: boolean;
  created_at: string;
}

export interface LiveRadarEvent {
  tenant_id: string;
  session_id: string;
  route: string;
  timestamp: string;
  probability: number;
  latency_ms: number;
  top_driver: string;
  action_dispatched: string;
}

export interface DriftWarningEvent {
  feature: string;
  psi_score: number;
  status: string;
  recommended_action: string;
}

export interface UsageMeteringResponse {
  tenant_id: string;
  subscription_tier?: string;
  total_metered_units: number;
  breakdown: Record<string, number>;
  avg_latency_ms: number;
  reconciliation?: {
    audit_prediction_rows: number;
    metered_single_scores: number;
    reconciled: boolean;
    estimated_bill_usd: number;
  };
}

export interface ScorecardDimension {
  id: number;
  dimension: string;
  benchmark: string;
  status: string;
  score: number;
  max_score: number;
}

export interface SaaSScorecardResponse {
  total_score: number;
  max_score: number;
  dimensions: ScorecardDimension[];
}

export interface HealthStatusResponse {
  status: string;
  model_loaded: boolean;
  model_version: string;
  model_path_exists: boolean;
  metrics_path_exists: boolean;
  load_error: string | null;
}

export interface AuditLogItem {
  id: number;
  session_id: string;
  customer_id_hash: string;
  route: string;
  prediction_label: number;
  booking_probability: number;
  conversion_tier: string;
  model_version: string;
  latency_ms: number;
  created_at: string;
}

export interface TenantApiKeyItem {
  id: number;
  name: string;
  key_prefix: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
  secret_key?: string;
}

export interface WebhookTestResponse {
  status: string;
  target_url: string;
  http_status_simulated: number;
  signature_header: string;
  payload: Record<string, unknown>;
}
