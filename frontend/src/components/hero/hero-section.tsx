"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Compass, Radio, Sparkles } from "lucide-react";
import { AviationGlobe3D, HERO_ROUTES } from "@/components/hero/aviation-globe-3d";

export function HeroSection() {
  const [selectedRoute, setSelectedRoute] = useState(HERO_ROUTES[0]);

  const tierStyle =
    selectedRoute.tier === "High Intent"
      ? "bg-[#e8f3ec] text-[#2d6a4f] border-[#c4decb]"
      : selectedRoute.tier === "Medium Intent"
      ? "bg-[#fbf3e6] text-[#9a6220] border-[#ebd6b5]"
      : "bg-[#fbeceb] text-[#b44c43] border-[#ecc9c5]";

  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#e4dfd5] bg-[#fcfbf8]/90 p-6 shadow-[0_2px_6px_rgba(26,33,30,0.03),0_20px_48px_-24px_rgba(26,33,30,0.12)] sm:p-10">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c3dad8] bg-[#e9f2f1] px-3.5 py-1 text-xs font-semibold text-[#1f5e5b]">
            <Sparkles className="h-3.5 w-3.5" />
            Real-Time Airline Intent OS · 0.90+ ROC-AUC
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#1a211e] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            Predict Passenger Booking Intent{" "}
            <span className="text-[#1f5e5b]">Before They Abandon.</span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-[#5c6660] sm:text-base">
            Isotonic-calibrated machine learning across 18 behavioral and real-time session signals.
            Score active flight searches in milliseconds, surface TreeSHAP drivers, and trigger
            precision commercial interventions.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/simulator"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1f5e5b] px-5 py-2.5 text-sm font-semibold text-[#fcfbf8] shadow-sm transition hover:bg-[#184b48]"
            >
              Launch Scenario Simulator
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/radar"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dfd9ce] bg-[#f4f1ea] px-4 py-2.5 text-sm font-semibold text-[#1a211e] transition hover:bg-[#eae5da]"
            >
              <Radio className="h-4 w-4 text-[#2d6a4f]" />
              Open Live Radar
            </Link>
          </div>

          <div className="pt-2">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c6660]">
              Spotlight 3D Flight Corridor
            </p>
            <div className="flex flex-wrap gap-2">
              {HERO_ROUTES.map((route) => {
                const active = route.id === selectedRoute.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setSelectedRoute(route)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition ${
                      active
                        ? "border-[#1f5e5b] bg-[#1f5e5b] text-[#fcfbf8]"
                        : "border-[#e4dfd5] bg-[#f7f4ed] text-[#5c6660] hover:text-[#1a211e]"
                    }`}
                  >
                    {route.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative lg:col-span-6">
          <div className="relative rounded-2xl border border-[#e4dfd5] bg-gradient-to-br from-[#f4f1ea] via-[#fcfbf8] to-[#e9f0ec] p-2">
            <div className="pointer-events-none absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#e4dfd5] bg-[#fcfbf8]/90 px-3 py-1 text-[11px] font-medium text-[#5c6660] backdrop-blur">
              <Compass className="h-3.5 w-3.5 text-[#1f5e5b]" />
              Drag to orbit 3D route globe
            </div>

            <AviationGlobe3D activeRoute={selectedRoute} />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4dfd5] bg-[#fcfbf8]/95 px-4 py-3 text-xs backdrop-blur">
              <div>
                <span className="text-[#5c6660]">Active Corridor: </span>
                <span className="font-mono font-semibold text-[#1a211e]">
                  {selectedRoute.label}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold text-[#1f5e5b]">
                  {(selectedRoute.probability * 100).toFixed(1)}%
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tierStyle}`}>
                  {selectedRoute.tier}
                </span>
              </div>
              <div className="w-full border-t border-[#eeeae1] pt-2 font-mono text-[11px] text-[#5c6660] sm:flex sm:justify-between">
                <span>Top Driver: {selectedRoute.driver}</span>
                <span>Inference: {selectedRoute.latencyMs} ms</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
