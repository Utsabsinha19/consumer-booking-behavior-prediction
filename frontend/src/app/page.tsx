"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, Award, Database, TrendingUp } from "lucide-react";
import { fetchModelMetrics } from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import { PerformanceCharts } from "@/components/charts/performance-charts";
import { HeroSection } from "@/components/hero/hero-section";

export default function OverviewPage() {
  const { data: metrics, isLoading, error } = useQuery({
    queryKey: ["model-metrics"],
    queryFn: fetchModelMetrics,
  });

  if (isLoading) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-[#5c6660]">
        Loading model evaluation metrics...
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <Card className="border-[#ecc9c5] bg-[#fbeceb]">
        <p className="text-sm text-[#b44c43]">
          Unable to load model metrics. Ensure the FastAPI backend service is reachable.
        </p>
      </Card>
    );
  }

  const { champion_metrics, dataset_summary, benchmark_comparison } = metrics;

  return (
    <div className="space-y-8">
      <HeroSection />

      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
          Model Performance & Governance Overview
        </h2>
        <p className="mt-1 text-sm text-[#5c6660]">
          Production model{" "}
          <span className="rounded bg-[#f0ece3] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#1f5e5b]">
            {metrics.model_version}
          </span>{" "}
          trained with fold-isolated SMOTE and Stratified 5-Fold GridSearchCV.
        </p>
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
    </div>
  );
}
