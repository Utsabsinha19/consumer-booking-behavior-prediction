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
      ? "#2d6a4f"
      : tier === "Medium Intent"
      ? "#b0722b"
      : "#b44c43";

  const badgeClass =
    tier === "High Intent"
      ? "bg-[#e8f3ec] text-[#2d6a4f] border-[#c4decb]"
      : tier === "Medium Intent"
      ? "bg-[#fbf3e6] text-[#9a6220] border-[#ebd6b5]"
      : "bg-[#fbeceb] text-[#b44c43] border-[#ecc9c5]";

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <svg width="210" height="125" viewBox="0 0 210 125" className="overflow-visible">
        <path
          d="M 27 105 A 78 78 0 0 1 183 105"
          fill="none"
          stroke="#e6e1d6"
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
          className="fill-[#1a211e] text-3xl font-bold"
        >
          {pct.toFixed(1)}%
        </text>
        <text
          x="105"
          y="108"
          textAnchor="middle"
          className="fill-[#5c6660] text-xs"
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
