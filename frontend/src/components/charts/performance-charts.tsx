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

const TOOLTIP_STYLE = {
  backgroundColor: "#fcfbf8",
  borderColor: "#e4dfd5",
  borderRadius: "10px",
  color: "#1a211e",
  fontSize: 12,
  boxShadow: "0 4px 12px rgba(26,33,30,0.08)",
};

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
            subtitle={`Champion Model AUC = ${metrics.champion_metrics.holdout_roc_auc.toFixed(4)}`}
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.roc_curve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4dfd5" />
                <XAxis
                  dataKey="fpr"
                  stroke="#6b756f"
                  fontSize={11}
                  tickFormatter={(v) => v.toFixed(1)}
                  label={{ value: "False Positive Rate", position: "insideBottom", offset: -4, fill: "#5c6660", fontSize: 11 }}
                />
                <YAxis
                  stroke="#6b756f"
                  fontSize={11}
                  domain={[0, 1]}
                  label={{ value: "True Positive Rate", angle: -90, position: "insideLeft", fill: "#5c6660", fontSize: 11 }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <ReferenceLine
                  segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]}
                  stroke="#b8b2a6"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="tpr"
                  stroke="#1f5e5b"
                  fill="#1f5e5b"
                  fillOpacity={0.14}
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
                <CartesianGrid strokeDasharray="3 3" stroke="#e4dfd5" />
                <XAxis
                  dataKey="recall"
                  stroke="#6b756f"
                  fontSize={11}
                  tickFormatter={(v) => v.toFixed(1)}
                  label={{ value: "Recall", position: "insideBottom", offset: -4, fill: "#5c6660", fontSize: 11 }}
                />
                <YAxis
                  stroke="#6b756f"
                  fontSize={11}
                  domain={[0, 1]}
                  label={{ value: "Precision", angle: -90, position: "insideLeft", fill: "#5c6660", fontSize: 11 }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="precision"
                  stroke="#2d6a4f"
                  fill="#2d6a4f"
                  fillOpacity={0.14}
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
              <span className="rounded-full border border-[#c3dad8] bg-[#e9f2f1] px-3 py-1 text-xs font-semibold text-[#1f5e5b]">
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
              className="w-full"
            />
            <div className="mt-2 flex justify-between text-xs font-medium text-[#5c6660]">
              <span>Precision: {(activePoint.precision * 100).toFixed(1)}%</span>
              <span>Recall: {(activePoint.recall * 100).toFixed(1)}%</span>
              <span>F1 Score: {(activePoint.f1 * 100).toFixed(1)}%</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl border border-[#e4dfd5] bg-[#f4f1ea] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-[#5c6660]">True Negative (TN)</p>
              <p className="mt-1 text-2xl font-bold text-[#1a211e]">{activePoint.tn.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#ebd6b5] bg-[#fbf3e6] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-[#9a6220]">False Positive (FP)</p>
              <p className="mt-1 text-2xl font-bold text-[#9a6220]">{activePoint.fp.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#ecc9c5] bg-[#fbeceb] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-[#b44c43]">False Negative (FN)</p>
              <p className="mt-1 text-2xl font-bold text-[#b44c43]">{activePoint.fn.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-[#c4decb] bg-[#e8f3ec] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-[#2d6a4f]">True Positive (TP)</p>
              <p className="mt-1 text-2xl font-bold text-[#2d6a4f]">{activePoint.tp.toLocaleString()}</p>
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
                <CartesianGrid strokeDasharray="3 3" stroke="#e4dfd5" />
                <XAxis dataKey="fold" stroke="#6b756f" fontSize={12} />
                <YAxis stroke="#6b756f" fontSize={12} domain={[0.8, 1.0]} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <ReferenceLine y={0.88} stroke="#2d6a4f" strokeDasharray="4 4" />
                <Bar dataKey="roc_auc" fill="#1f5e5b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Top 15 Predictive Features & Directional Impact"
          subtitle="Moss green bars indicate positive correlation with booking completion; terracotta bars indicate negative correlation"
        />
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[...metrics.top_features].reverse()}
              layout="vertical"
              margin={{ left: 160, right: 24, top: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e4dfd5" />
              <XAxis type="number" stroke="#6b756f" fontSize={11} />
              <YAxis
                type="category"
                dataKey="feature"
                stroke="#37413c"
                fontSize={11}
                width={150}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                {[...metrics.top_features].reverse().map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.direction === "positive" ? "#2d6a4f" : "#b44c43"}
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
