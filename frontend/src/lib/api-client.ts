import type {
  BatchJobResponse,
  BatchJobStatusResponse,
  ModelMetricsResponse,
  SinglePredictionRequest,
  SinglePredictionResponse,
} from "@/types/prediction";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || `API request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchModelMetrics(): Promise<ModelMetricsResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/model/metrics`, {
    cache: "no-store",
  });
  return handleResponse<ModelMetricsResponse>(res);
}

export async function predictSingleBooking(
  payload: SinglePredictionRequest
): Promise<SinglePredictionResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/predict`, {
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

  const res = await fetch(`${API_BASE_URL}/api/v1/batch-predict`, {
    method: "POST",
    body: formData,
  });
  return handleResponse<BatchJobResponse>(res);
}

export async function fetchBatchJobStatus(
  jobId: string
): Promise<BatchJobStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/batch-predict/${jobId}`, {
    cache: "no-store",
  });
  return handleResponse<BatchJobStatusResponse>(res);
}

export function getBatchDownloadUrl(jobId: string): string {
  return `${API_BASE_URL}/api/v1/batch-predict/${jobId}/download`;
}
