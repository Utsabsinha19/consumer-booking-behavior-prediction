"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Award,
  Database,
  Download,
  KeyRound,
  Layers,
  Printer,
  Radio,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { fetchModelMetrics } from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import { PerformanceCharts } from "@/components/charts/performance-charts";
import { HeroSection } from "@/components/hero/hero-section";

export default function OverviewPage() {
  const { data: metrics, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["model-metrics"],
    queryFn: fetchModelMetrics,
  });

  const handleExportSummary = () => {
    if (!metrics) return;
    const blob = new Blob([JSON.stringify(metrics, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aerointent-model-report-${metrics.model_version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quickStartSteps = [
    {
      step: "01",
      title: "Simulate Session",
      desc: "Test live passenger intent & TreeSHAP drivers",
      href: "/simulator",
      icon: Activity,
    },
    {
      step: "02",
      title: "Score Batch CSV",
      desc: "Upload cohorts or download a sample CSV",
      href: "/batch",
      icon: Layers,
    },
    {
      step: "03",
      title: "Watch Live Radar",
      desc: "Stream real-time SSE intent & drift alerts",
      href: "/radar",
      icon: Radio,
    },
    {
      step: "04",
      title: "API Keys & Quota",
      desc: "Generate keys & copy SDK integration code",
      href: "/settings",
      icon: KeyRound,
    },
  ];

  return (
    <div className="space-y-8">
      <HeroSection />

      {/* Client Quick-Start Bar */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickStartSteps.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-start justify-between rounded-2xl border border-[#e4dfd5] bg-[#fcfbf8] p-4 transition hover:border-[#1f5e5b]/40 hover:bg-[#f7f4ed]"
            >
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#1f5e5b]">
                  <span>Step {item.step}</span>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1 text-sm font-semibold text-[#1a211e]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[#5c6660]">{item.desc}</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 text-[#858e88] transition group-hover:translate-x-0.5 group-hover:text-[#1f5e5b]" />
            </Link>
          );
        })}
      </section>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-8 w-80 animate-pulse rounded-lg bg-[#e9e4da]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-[#e4dfd5] bg-[#fcfbf8]"
              />
            ))}
          </div>
        </div>
      ) : error || !metrics ? (
        <Card className="border-[#ecc9c5] bg-[#fbeceb]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#b44c43]">
              Unable to load model metrics. Ensure the FastAPI backend service is reachable (cold starts may take a few seconds).
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#b44c43] px-3 py-1.5 text-xs font-semibold text-[#fcfbf8] hover:bg-[#9c3e36]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
              Retry Connection
            </button>
          </div>
        </Card>
      ) : (
        (() => {
          const { champion_metrics, dataset_summary, benchmark_comparison } = metrics;
          return (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
                    Model Performance &amp; Governance Overview
                  </h2>
                  <p className="mt-1 text-sm text-[#5c6660]">
                    Production model{" "}
                    <span className="rounded bg-[#f0ece3] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#1f5e5b]">
                      {metrics.model_version}
                    </span>{" "}
                    trained with fold-isolated SMOTE and Stratified 5-Fold GridSearchCV.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportSummary}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-3.5 py-2 text-xs font-semibold text-[#1a211e] hover:bg-[#f7f4ed]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#1f5e5b]" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f5e5b] px-3.5 py-2 text-xs font-semibold text-[#fcfbf8] hover:bg-[#184b48]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / Save PDF
                  </button>
                </div>
              </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#5c6660]">
              Holdout ROC-AUC
            </span>
            <Award className="h-4 w-4 text-[#2d6a4f]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1a211e]">
            {champion_metrics.holdout_roc_auc.toFixed(4)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#2d6a4f]">
            Target Gate ≥ 0.8800
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#5c6660]">
              Relative Gain vs Baseline
            </span>
            <TrendingUp className="h-4 w-4 text-[#1f5e5b]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1a211e]">
            +{champion_metrics.relative_improvement_pct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-[#5c6660]">
            Over Logistic Regression
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#5c6660]">
              5-Fold CV ROC-AUC
            </span>
            <Activity className="h-4 w-4 text-[#4b5e7a]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1a211e]">
            {champion_metrics.cv_roc_auc_mean.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-[#5c6660]">
            Std Dev ± {champion_metrics.cv_roc_auc_std.toFixed(4)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#5c6660]">
              Clean Records Trained
            </span>
            <Database className="h-4 w-4 text-[#b0722b]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1a211e]">
            {dataset_summary.clean_rows.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#5c6660]">
            {(dataset_summary.positive_rate * 100).toFixed(1)}% conversion rate
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Model Benchmark Comparison"
          subtitle="Stratified 5-Fold CV and 20% Holdout Test evaluation across candidate architectures"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4dfd5] text-xs uppercase text-[#5c6660]">
                <th className="py-2.5 pr-4">Model Architecture</th>
                <th className="py-2.5 px-4">CV ROC-AUC (Mean ± Std)</th>
                <th className="py-2.5 pl-4">Holdout ROC-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeeae1]">
              {benchmark_comparison.map((row) => (
                <tr key={row.model} className="hover:bg-[#f4f1ea]">
                  <td className="py-3 pr-4 font-medium text-[#1a211e]">{row.model}</td>
                  <td className="py-3 px-4 font-mono text-[#5c6660]">
                    {row.cv_roc_auc_mean.toFixed(4)} ± {row.cv_roc_auc_std.toFixed(4)}
                  </td>
                  <td className="py-3 pl-4 font-mono font-semibold text-[#1f5e5b]">
                    {row.holdout_roc_auc.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PerformanceCharts metrics={metrics} />
            </>
          );
        })()
      )}
    </div>
  );
}
