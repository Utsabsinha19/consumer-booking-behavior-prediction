import type {
  BatchJobResponse,
  BatchJobStatusResponse,
  CampaignRule,
  DriftReportResponse,
  ModelMetricsResponse,
  SaaSScorecardResponse,
  SinglePredictionRequest,
  SinglePredictionResponse,
  UsageMeteringResponse,
} from "@/types/prediction";

function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    // Server-side (SSR / Server Actions): use Vercel service binding if present
    return (
      process.env.BACKEND_URL?.replace(/\/$/, "") ||
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
      "http://localhost:8001"
    );
  }
  // Browser: use relative path "" on Vercel so /api/(.*) rewrite routes to backend
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || `API request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchModelMetrics(): Promise<ModelMetricsResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/model/metrics`, {
    cache: "no-store",
  });
  return handleResponse<ModelMetricsResponse>(res);
}

export async function predictSingleBooking(
  payload: SinglePredictionRequest
): Promise<SinglePredictionResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<SinglePredictionResponse>(res);
}

export async function submitBatchCsv(
  file: File,
  threshold = 0.5
): Promise<BatchJobResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("threshold", String(threshold));

  const res = await fetch(`${getApiBaseUrl()}/api/v1/batch-predict`, {
    method: "POST",
    body: formData,
  });
  return handleResponse<BatchJobResponse>(res);
}

export async function fetchBatchJobStatus(
  jobId: string
): Promise<BatchJobStatusResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/batch-predict/${jobId}`, {
    cache: "no-store",
  });
  return handleResponse<BatchJobStatusResponse>(res);
}

export function getBatchDownloadUrl(jobId: string): string {
  return `${getApiBaseUrl()}/api/v1/batch-predict/${jobId}/download`;
}

export async function fetchDriftReport(
  tenantId = "airline_default_prod"
): Promise<DriftReportResponse> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/telemetry/drift?tenant_id=${encodeURIComponent(tenantId)}`,
    { cache: "no-store" }
  );
  return handleResponse<DriftReportResponse>(res);
}

export async function fetchCampaignRules(
  tenantId = "airline_default_prod"
): Promise<CampaignRule[]> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/campaigns/rules`, {
    headers: { "X-Tenant-ID": tenantId },
    cache: "no-store",
  });
  return handleResponse<CampaignRule[]>(res);
}

export async function createCampaignRule(
  payload: {
    name: string;
    min_probability: number;
    max_probability: number;
    route_category: string;
    action_type: string;
    webhook_url: string;
  },
  tenantId = "airline_default_prod",
  role = "Administrator"
): Promise<CampaignRule> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/campaigns/rules`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Tenant-ID": tenantId,
      "X-Role": role,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<CampaignRule>(res);
}

export async function fetchResilienceMatrix(): Promise<{
  ha_sla_target: string;
  degradation_protocols: Array<{ scenario: string; action: string; status: string }>;
}> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/governance/resilience`, {
    cache: "no-store",
  });
  return handleResponse(res);
}

export async function fetchTraceabilityMatrix(): Promise<{
  total_requirements: number;
  passed_count: number;
  items: Array<{ id: string; category: string; mandate: string; component: string; gate: string }>;
}> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/governance/traceability`, {
    cache: "no-store",
  });
  return handleResponse(res);
}

export async function fetchAbExperimentSummary(tenantId = "airline_default_prod"): Promise<{
  experiment_id: string;
  tenant_id: string;
  treatment_count: number;
  control_count: number;
  treatment_mean_prob: number;
  control_mean_prob: number;
}> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/experiments/summary?tenant_id=${encodeURIComponent(tenantId)}`,
    { cache: "no-store" }
  );
  return handleResponse(res);
}

export async function fetchReleaseSignoff(): Promise<{
  release_ready: boolean;
  passed_count: number;
  total_deliverables: number;
  deliverables: Array<{
    id: number;
    deliverable: string;
    artifact: string;
    criterion: string;
    status: string;
  }>;
}> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/governance/release-signoff`, {
    cache: "no-store",
  });
  return handleResponse(res);
}

export async function fetchObservabilityAlerts(tenantId = "airline_default_prod"): Promise<{
  tenant_id: string;
  domains: Array<{ domain: string; sla: string; status: string }>;
}> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/observability/alerts?tenant_id=${encodeURIComponent(tenantId)}`,
    { cache: "no-store" }
  );
  return handleResponse(res);
}

export function getLiveRadarUrl(tenantId = "airline_default_prod"): string {
  return `${getApiBaseUrl()}/api/v1/telemetry/live-radar?tenant_id=${encodeURIComponent(tenantId)}&max_events=50`;
}

export async function fetchUsageMetering(
  tenantId = "airline_default_prod"
): Promise<UsageMeteringResponse> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/v1/metering/usage?tenant_id=${encodeURIComponent(tenantId)}`,
    { cache: "no-store" }
  );
  return handleResponse<UsageMeteringResponse>(res);
}

export async function fetchSaaSScorecard(): Promise<SaaSScorecardResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/governance/scorecard`, {
    cache: "no-store",
  });
  return handleResponse<SaaSScorecardResponse>(res);
}
