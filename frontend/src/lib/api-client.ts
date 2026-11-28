import type {
  BatchJobResponse,
  BatchJobStatusResponse,
  ModelMetricsResponse,
  SinglePredictionRequest,
  SinglePredictionResponse,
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
