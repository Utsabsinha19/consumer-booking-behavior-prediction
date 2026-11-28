"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader } from "@/components/ui/card";
import type { ModelMetricsResponse } from "@/types/prediction";

export function PerformanceCharts({ metrics }: { metrics: ModelMetricsResponse }) {
  const [selectedThreshold, setSelectedThreshold] = useState<number>(0.5);

  const activePoint =
    metrics.threshold_sweep.find(
      (p) => Math.abs(p.threshold - selectedThreshold) < 0.03
    ) || metrics.threshold_sweep[9];

  const foldData = metrics.champion_metrics.cv_fold_scores.map((score, i) => ({
    fold: `Fold ${i + 1}`,
    roc_auc: score,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="ROC Curve (Holdout Test Set)"
            subtitle={`Champion XGBoost AUC = ${metrics.champion_metrics.holdout_roc_auc.toFixed(4)}`}
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.roc_curve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="fpr"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickFormatter={(v) => v.toFixed(1)}
                  label={{ value: "False Positive Rate", position: "insideBottom", offset: -4, fill: "#94a3b8", fontSize: 11 }}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  domain={[0, 1]}
                  label={{ value: "True Positive Rate", angle: -90, position: "insideLeft", fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                />
                <ReferenceLine
                  segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]}
                  stroke="#475569"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="tpr"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Precision-Recall Curve"
            subtitle={`Average Precision (PR-AUC) = ${metrics.champion_metrics.holdout_pr_auc.toFixed(4)}`}
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.pr_curve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="recall"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickFormatter={(v) => v.toFixed(1)}
                  label={{ value: "Recall", position: "insideBottom", offset: -4, fill: "#94a3b8", fontSize: 11 }}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  domain={[0, 1]}
                  label={{ value: "Precision", angle: -90, position: "insideLeft", fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="precision"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.18}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Interactive Confusion Matrix & Threshold Tuning"
            subtitle="Adjust classification threshold to balance campaign precision vs. recall"
            action={
              <span className="rounded-md bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-blue-400">
                Threshold: {selectedThreshold.toFixed(2)}
              </span>
            }
          />
          <div className="mb-5">
            <input
              type="range"
              min={0.05}
              max={0.95}
              step={0.05}
              value={selectedThreshold}
              onChange={(e) => setSelectedThreshold(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="mt-2 flex justify-between text-xs text-slate-400">
              <span>Precision: {(activePoint.precision * 100).toFixed(1)}%</span>
              <span>Recall: {(activePoint.recall * 100).toFixed(1)}%</span>
              <span>F1 Score: {(activePoint.f1 * 100).toFixed(1)}%</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg border border-slate-700/80 bg-slate-800/60 p-4">
              <p className="text-xs uppercase tracking-wider text-slate-400">True Negative (TN)</p>
              <p className="mt-1 text-2xl font-bold text-slate-100">{activePoint.tn.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-xs uppercase tracking-wider text-amber-300">False Positive (FP)</p>
              <p className="mt-1 text-2xl font-bold text-amber-300">{activePoint.fp.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
              <p className="text-xs uppercase tracking-wider text-rose-300">False Negative (FN)</p>
              <p className="mt-1 text-2xl font-bold text-rose-300">{activePoint.fn.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-xs uppercase tracking-wider text-emerald-300">True Positive (TP)</p>
              <p className="mt-1 text-2xl font-bold text-emerald-300">{activePoint.tp.toLocaleString()}</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Stratified 5-Fold CV Stability"
            subtitle={`Mean ROC-AUC: ${metrics.champion_metrics.cv_roc_auc_mean.toFixed(4)} ± ${metrics.champion_metrics.cv_roc_auc_std.toFixed(4)}`}
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={foldData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="fold" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0.8, 1.0]} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                />
                <ReferenceLine y={0.88} stroke="#10b981" strokeDasharray="4 4" />
                <Bar dataKey="roc_auc" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Top 15 Predictive Features & Directional Impact"
          subtitle="Green bars indicate positive correlation with booking completion; rose bars indicate negative correlation"
        />
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[...metrics.top_features].reverse()}
              layout="vertical"
              margin={{ left: 160, right: 24, top: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#94a3b8" fontSize={11} />
              <YAxis
                type="category"
                dataKey="feature"
                stroke="#cbd5e1"
                fontSize={11}
                width={150}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
              />
              <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                {[...metrics.top_features].reverse().map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.direction === "positive" ? "#10b981" : "#f43f5e"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
