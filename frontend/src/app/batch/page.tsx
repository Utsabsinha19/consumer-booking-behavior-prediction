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
import { useWorkspace } from "@/components/workspace-provider";
import type { BatchJobStatusResponse } from "@/types/prediction";

const SAMPLE_CSV_CONTENT = [
  "customer_id,num_passengers,sales_channel,trip_type,purchase_lead,length_of_stay,flight_hour,flight_day,route,booking_origin,wants_extra_baggage,wants_preferred_seat,wants_in_flight_meals,flight_duration",
  "pax_1001,2,Internet,RoundTrip,42,7,14,Fri,LHR-JFK,United Kingdom,1,1,1,8.2",
  "pax_1002,1,Mobile,OneWay,5,2,9,Mon,KUL-SIN,Malaysia,0,0,0,1.1",
  "pax_1003,3,Internet,RoundTrip,65,14,19,Sat,SYD-LAX,Australia,1,1,1,13.8",
  "pax_1004,1,Internet,RoundTrip,18,4,11,Wed,SIN-NRT,Singapore,1,0,1,6.9",
  "pax_1005,2,Mobile,OneWay,3,1,22,Sun,MEL-AKL,Australia,0,0,0,3.6",
  "pax_1006,4,Internet,RoundTrip,90,10,16,Thu,DXB-LHR,United Arab Emirates,1,1,1,7.4",
  "pax_1007,1,Internet,CircleTrip,31,12,8,Tue,JFK-DEN,United States,1,1,0,4.2",
  "pax_1008,2,Mobile,RoundTrip,9,3,20,Fri,KUL-SYD,Malaysia,0,1,0,8.1",
].join("\n");

export default function BatchPage() {
  const { tenantId } = useWorkspace();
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
      const ticket = await submitBatchCsv(selectedFile, 0.5, tenantId);
      setJobId(ticket.job_id);
      const initial = await fetchBatchJobStatus(ticket.job_id);
      setJobStatus(initial);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Batch upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aerointent_sample_cohort.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
            Batch Scoring & Audience Segmentation Hub
          </h2>
          <p className="mt-1 text-sm text-[#5c6660]">
            Upload tabular CSV cohorts (up to 50,000 rows) for asynchronous worker scoring and export.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSample}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-3.5 py-2 text-xs font-semibold text-[#1a211e] hover:bg-[#f7f4ed]"
        >
          <Download className="h-3.5 w-3.5 text-[#1f5e5b]" />
          Download Sample Cohort CSV
        </button>
      </div>

      <Card>
        <CardHeader
          title="Upload Booking Cohort CSV"
          subtitle="Accepts raw schema columns matching Section 7 of the PRD"
        />
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d7d1c5] bg-[#f4f1ea]/70 p-8 text-center">
          <UploadCloud className="mb-3 h-10 w-10 text-[#1f5e5b]" />
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="text-sm text-[#5c6660] file:mr-4 file:rounded-lg file:border-0 file:bg-[#1f5e5b] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#fcfbf8] hover:file:bg-[#184b48]"
          />
          {selectedFile ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-[#5c6660]">
              <FileSpreadsheet className="h-4 w-4 text-[#2d6a4f]" />
              {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </p>
          ) : null}

          <button
            type="button"
            disabled={!selectedFile || isUploading}
            onClick={handleUpload}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1f5e5b] px-5 py-2.5 text-sm font-semibold text-[#fcfbf8] transition hover:bg-[#184b48] disabled:opacity-50"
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

          {errorMsg ? <p className="mt-3 text-xs text-[#b44c43]">{errorMsg}</p> : null}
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
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2d6a4f] px-4 py-2 text-xs font-semibold text-[#fcfbf8] hover:bg-[#245640]"
                  >
                    <Download className="h-4 w-4" />
                    Download Scored CSV
                  </a>
                ) : null
              }
            />

            <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-[#e6e1d6]">
              <div
                className="h-full bg-[#1f5e5b] transition-all duration-300"
                style={{ width: `${jobStatus.progress_pct}%` }}
              />
            </div>

            {jobStatus.status === "COMPLETED" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-[#e4dfd5] bg-[#f4f1ea] p-4">
                  <span className="text-xs text-[#5c6660]">Mean Probability</span>
                  <p className="mt-1 text-2xl font-bold text-[#1a211e]">
                    {(jobStatus.mean_probability * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#c4decb] bg-[#e8f3ec] p-4">
                  <span className="text-xs font-medium text-[#2d6a4f]">High Intent (≥70%)</span>
                  <p className="mt-1 text-2xl font-bold text-[#2d6a4f]">
                    {jobStatus.high_intent_count.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-[#ebd6b5] bg-[#fbf3e6] p-4">
                  <span className="text-xs font-medium text-[#9a6220]">Medium Intent (40-70%)</span>
                  <p className="mt-1 text-2xl font-bold text-[#9a6220]">
                    {jobStatus.medium_intent_count.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-[#ecc9c5] bg-[#fbeceb] p-4">
                  <span className="text-xs font-medium text-[#b44c43]">Low Intent (&lt;40%)</span>
                  <p className="mt-1 text-2xl font-bold text-[#b44c43]">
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
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4dfd5" />
                    <XAxis dataKey="bucket" stroke="#6b756f" fontSize={11} />
                    <YAxis stroke="#6b756f" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fcfbf8",
                        borderColor: "#e4dfd5",
                        borderRadius: "10px",
                        color: "#1a211e",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="#1f5e5b" radius={[6, 6, 0, 0]} />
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
