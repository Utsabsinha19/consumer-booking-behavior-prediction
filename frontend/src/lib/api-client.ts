import type {
  AuditLogItem,
  BatchJobResponse,
  BatchJobStatusResponse,
  CampaignRule,
  DriftReportResponse,
  HealthStatusResponse,
  ModelMetricsResponse,
  SaaSScorecardResponse,
  SinglePredictionRequest,
  SinglePredictionResponse,
  TenantApiKeyItem,
  UsageMeteringResponse,
  WebhookTestResponse,
} from "@/types/prediction";

function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("aerointent_access_token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
}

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
  threshold = 0.5,
  tenantId = "airline_default_prod"
): Promise<BatchJobResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("threshold", String(threshold));

  const res = await fetch(`${getApiBaseUrl()}/api/v1/batch-predict`, {
    method: "POST",
    headers: { "X-Tenant-ID": tenantId },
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

export async function fetchHealthStatus(): Promise<HealthStatusResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/health`, {
    cache: "no-store",
  });
  return handleResponse<HealthStatusResponse>(res);
}

export async function loginWorkspace(payload: {
  name: string;
  email: string;
  role: string;
  tenant_id: string;
}): Promise<{
  access_token: string;
  token_type: string;
  expires_in: number;
  user: { name: string; email: string; role: string; tenant_id: string };
}> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function fetchAuditLogs(
  tenantId = "airline_default_prod",
  tier = "ALL",
  route = "",
  limit = 40
): Promise<{ tenant_id: string; count: number; items: AuditLogItem[] }> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (tier && tier !== "ALL") params.set("tier", tier);
  if (route && route.trim()) params.set("route", route.trim());
  const res = await fetch(`${getApiBaseUrl()}/api/v1/audit-logs?${params.toString()}`, {
    headers: getAuthHeaders({ "X-Tenant-ID": tenantId }),
    cache: "no-store",
  });
  return handleResponse(res);
}

export async function fetchApiKeys(
  tenantId = "airline_default_prod"
): Promise<{ tenant_id: string; items: TenantApiKeyItem[] }> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/api-keys`, {
    headers: { "X-Tenant-ID": tenantId },
    cache: "no-store",
  });
  return handleResponse(res);
}

export async function createApiKey(
  payload: { name: string; role: string },
  tenantId = "airline_default_prod",
  role = "Administrator"
): Promise<TenantApiKeyItem> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/api-keys`, {
    method: "POST",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
      "X-Tenant-ID": tenantId,
      "X-Role": role,
    }),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function revokeApiKey(
  keyId: number,
  tenantId = "airline_default_prod",
  role = "Administrator"
): Promise<{ id: number; is_active: boolean; status: string }> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/api-keys/${keyId}`, {
    method: "DELETE",
    headers: getAuthHeaders({
      "X-Tenant-ID": tenantId,
      "X-Role": role,
    }),
  });
  return handleResponse(res);
}

export async function testCampaignWebhook(
  payload: { webhook_url: string; rule_name: string; action_type: string },
  tenantId = "airline_default_prod",
  role = "Administrator"
): Promise<WebhookTestResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/v1/campaigns/webhook-test`, {
    method: "POST",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
      "X-Tenant-ID": tenantId,
      "X-Role": role,
    }),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}
