"use client";

import type { ConversionTier } from "@/types/prediction";

export function ProbabilityGauge({
  probability,
  tier,
}: {
  probability: number;
  tier: ConversionTier;
}) {
  const pct = Math.round(probability * 1000) / 10;
  const radius = 78;
  const circumference = Math.PI * radius;
  const offset = circumference * (1 - Math.min(Math.max(probability, 0), 1));

  const strokeColor =
    tier === "High Intent"
      ? "#10b981"
      : tier === "Medium Intent"
      ? "#f59e0b"
      : "#ef4444";

  const badgeClass =
    tier === "High Intent"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      : tier === "Medium Intent"
      ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
      : "bg-rose-500/15 text-rose-400 border-rose-500/30";

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <svg width="210" height="125" viewBox="0 0 210 125" className="overflow-visible">
        <path
          d="M 27 105 A 78 78 0 0 1 183 105"
          fill="none"
          stroke="#1e293b"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 27 105 A 78 78 0 0 1 183 105"
          fill="none"
          stroke={strokeColor}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.3s ease" }}
        />
        <text
          x="105"
          y="88"
          textAnchor="middle"
          className="fill-slate-100 text-3xl font-bold"
        >
          {pct.toFixed(1)}%
        </text>
        <text
          x="105"
          y="108"
          textAnchor="middle"
          className="fill-slate-400 text-xs"
        >
          Conversion Probability
        </text>
      </svg>

      <span
        className={`mt-2 inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeClass}`}
      >
        {tier}
      </span>
    </div>
  );
}
