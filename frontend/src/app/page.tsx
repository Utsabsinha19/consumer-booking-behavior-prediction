"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, Award, Database, TrendingUp } from "lucide-react";
import { fetchModelMetrics } from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import { PerformanceCharts } from "@/components/charts/performance-charts";

export default function OverviewPage() {
  const { data: metrics, isLoading, error } = useQuery({
    queryKey: ["model-metrics"],
    queryFn: fetchModelMetrics,
  });

  if (isLoading) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-slate-400">
        Loading model evaluation metrics from FastAPI...
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <Card className="border-rose-500/30 bg-rose-950/20">
        <p className="text-sm text-rose-300">
          Unable to load model metrics. Ensure the FastAPI backend is running on{" "}
          <code className="rounded bg-slate-800 px-1.5 py-0.5">http://localhost:8000</code>.
        </p>
      </Card>
    );
  }

  const { champion_metrics, dataset_summary, benchmark_comparison } = metrics;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Model Performance & Governance Overview
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Production model <span className="font-mono text-blue-400">{metrics.model_version}</span>{" "}
          trained with fold-isolated SMOTE and Stratified 5-Fold GridSearchCV.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Holdout ROC-AUC
            </span>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            {champion_metrics.holdout_roc_auc.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-emerald-400">
            Target Gate ≥ 0.8800
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Relative Gain vs Baseline
            </span>
            <TrendingUp className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            +{champion_metrics.relative_improvement_pct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Over Logistic Regression
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              5-Fold CV ROC-AUC
            </span>
            <Activity className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            {champion_metrics.cv_roc_auc_mean.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Std Dev ± {champion_metrics.cv_roc_auc_std.toFixed(4)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Clean Records Trained
            </span>
            <Database className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            {dataset_summary.clean_rows.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">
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
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="py-2.5 pr-4">Model Architecture</th>
                <th className="py-2.5 px-4">CV ROC-AUC (Mean ± Std)</th>
                <th className="py-2.5 pl-4">Holdout ROC-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {benchmark_comparison.map((row) => (
                <tr key={row.model} className="hover:bg-slate-800/30">
                  <td className="py-3 pr-4 font-medium text-slate-200">{row.model}</td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {row.cv_roc_auc_mean.toFixed(4)} ± {row.cv_roc_auc_std.toFixed(4)}
                  </td>
                  <td className="py-3 pl-4 font-mono font-semibold text-blue-400">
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
