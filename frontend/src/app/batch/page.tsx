"use client";

import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, Loader2, UploadCloud } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fetchBatchJobStatus,
  getBatchDownloadUrl,
  submitBatchCsv,
} from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import type { BatchJobStatusResponse } from "@/types/prediction";

export default function BatchPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<BatchJobStatusResponse | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    if (jobStatus?.status === "COMPLETED" || jobStatus?.status === "FAILED") return;

    const timer = setInterval(async () => {
      try {
        const status = await fetchBatchJobStatus(jobId);
        setJobStatus(status);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to poll job status");
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [jobId, jobStatus?.status]);

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setErrorMsg(null);
    setJobStatus(null);
    try {
      const ticket = await submitBatchCsv(selectedFile, 0.5);
      setJobId(ticket.job_id);
      const initial = await fetchBatchJobStatus(ticket.job_id);
      setJobStatus(initial);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Batch upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Batch Scoring & Audience Segmentation Hub
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Upload tabular CSV cohorts (up to 50,000 rows) for asynchronous Celery worker scoring and export.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Upload Booking Cohort CSV"
          subtitle="Accepts raw schema columns matching Section 7 of the PRD"
        />
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/50 p-8 text-center">
          <UploadCloud className="mb-3 h-10 w-10 text-blue-400" />
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-500"
          />
          {selectedFile ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </p>
          ) : null}

          <button
            type="button"
            disabled={!selectedFile || isUploading}
            onClick={handleUpload}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Dispatching Batch Job...
              </>
            ) : (
              "Start Asynchronous Batch Scoring"
            )}
          </button>

          {errorMsg ? <p className="mt-3 text-xs text-rose-400">{errorMsg}</p> : null}
        </div>
      </Card>

      {jobStatus ? (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={`Job Ticket: ${jobStatus.job_id}`}
              subtitle={`Status: ${jobStatus.status} • ${jobStatus.processed_records.toLocaleString()} / ${jobStatus.total_records.toLocaleString()} records`}
              action={
                jobStatus.status === "COMPLETED" ? (
                  <a
                    href={getBatchDownloadUrl(jobStatus.job_id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Download className="h-4 w-4" />
                    Download Scored CSV
                  </a>
                ) : null
              }
            />

            <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${jobStatus.progress_pct}%` }}
              />
            </div>

            {jobStatus.status === "COMPLETED" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
                  <span className="text-xs text-slate-400">Mean Probability</span>
                  <p className="mt-1 text-2xl font-bold text-white">
                    {(jobStatus.mean_probability * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <span className="text-xs text-emerald-300">High Intent (≥70%)</span>
                  <p className="mt-1 text-2xl font-bold text-emerald-300">
                    {jobStatus.high_intent_count.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                  <span className="text-xs text-amber-300">Medium Intent (40-70%)</span>
                  <p className="mt-1 text-2xl font-bold text-amber-300">
                    {jobStatus.medium_intent_count.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
                  <span className="text-xs text-rose-300">Low Intent (&lt;40%)</span>
                  <p className="mt-1 text-2xl font-bold text-rose-300">
                    {jobStatus.low_intent_count.toLocaleString()}
                  </p>
                </div>
              </div>
            ) : null}
          </Card>

          {jobStatus.status === "COMPLETED" && jobStatus.histogram.length > 0 ? (
            <Card>
              <CardHeader
                title="Conversion Probability Distribution"
                subtitle="Histogram of scored customer intent probabilities across the uploaded cohort"
              />
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={jobStatus.histogram}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="bucket" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                    />
                    <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
