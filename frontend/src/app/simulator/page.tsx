"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowDownRight, ArrowUpRight, Loader2, Sparkles } from "lucide-react";
import { predictSingleBooking } from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import { ProbabilityGauge } from "@/components/charts/probability-gauge";
import type { SinglePredictionResponse } from "@/types/prediction";

const simulatorSchema = z.object({
  customer_id: z.string().min(1),
  num_passengers: z.coerce.number().int().min(1).max(9),
  sales_channel: z.enum(["Internet", "Mobile", "Direct", "Travel Agent"]),
  trip_type: z.enum(["RoundTrip", "OneWay", "CircleTrip"]),
  purchase_lead: z.coerce.number().int().min(0).max(730),
  length_of_stay: z.coerce.number().int().min(0).max(365),
  flight_hour: z.coerce.number().int().min(0).max(23),
  flight_day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
  route: z.string().min(3).max(12),
  geo_network: z.string().min(2).max(16),
  flight_duration: z.coerce.number().min(0.5).max(20.0),
  wants_extra_baggage: z.coerce.number().int().min(0).max(1),
  wants_preferred_seat: z.coerce.number().int().min(0).max(1),
  wants_in_flight_meals: z.coerce.number().int().min(0).max(1),
  threshold: z.coerce.number().min(0.05).max(0.95),
});

type SimulatorFormValues = z.infer<typeof simulatorSchema>;

export default function SimulatorPage() {
  const [result, setResult] = useState<SinglePredictionResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue } = useForm<SimulatorFormValues>({
    resolver: zodResolver(simulatorSchema),
    defaultValues: {
      customer_id: "CUST-98214",
      num_passengers: 2,
      sales_channel: "Direct",
      trip_type: "RoundTrip",
      purchase_lead: 18,
      length_of_stay: 4,
      flight_hour: 10,
      flight_day: "Wed",
      route: "KULSIN",
      geo_network: "APAC",
      flight_duration: 1.5,
      wants_extra_baggage: 1,
      wants_preferred_seat: 1,
      wants_in_flight_meals: 0,
      threshold: 0.5,
    },
  });

  const purchaseLead = watch("purchase_lead");
  const flightDuration = watch("flight_duration");
  const numPassengers = watch("num_passengers");

  const onSubmit = async (values: SimulatorFormValues) => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await predictSingleBooking(values);
      setResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Prediction request failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Single-Customer Scenario Simulator
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Adjust behavioral, itinerary, and ancillary parameters to score real-time booking completion intent.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Journey & Passenger Parameters"
            subtitle="Mirrors Pydantic v2 /api/v1/predict contract"
          />
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Customer ID
                </label>
                <input
                  {...register("customer_id")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Sales Channel
                </label>
                <select
                  {...register("sales_channel")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                >
                  <option value="Internet">Internet</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Direct">Direct</option>
                  <option value="Travel Agent">Travel Agent</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Trip Type
                </label>
                <select
                  {...register("trip_type")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                >
                  <option value="RoundTrip">RoundTrip</option>
                  <option value="OneWay">OneWay</option>
                  <option value="CircleTrip">CircleTrip</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Route (IATA Pair)
                </label>
                <input
                  {...register("route")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Flight Day
                </label>
                <select
                  {...register("flight_day")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                >
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Flight Hour (0-23)
                </label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  {...register("flight_hour")}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Purchase Lead Time</span>
                  <span className="font-mono text-blue-400">{purchaseLead} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={365}
                  value={purchaseLead}
                  onChange={(e) => setValue("purchase_lead", Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Flight Duration</span>
                  <span className="font-mono text-blue-400">{flightDuration} hrs</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={flightDuration}
                  onChange={(e) => setValue("flight_duration", Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Passengers</span>
                  <span className="font-mono text-blue-400">{numPassengers}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={9}
                  value={numPassengers}
                  onChange={(e) => setValue("num_passengers", Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { name: "wants_extra_baggage", label: "Extra Baggage" },
                { name: "wants_preferred_seat", label: "Preferred Seat" },
                { name: "wants_in_flight_meals", label: "In-Flight Meals" },
              ].map((item) => (
                <label
                  key={item.name}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs font-medium text-slate-200"
                >
                  <span>{item.label}</span>
                  <select
                    {...register(item.name as keyof SimulatorFormValues)}
                    className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-100"
                  >
                    <option value={1}>Yes</option>
                    <option value={0}>No</option>
                  </select>
                </label>
              ))}
            </div>

            {errorMsg ? (
              <p className="text-xs text-rose-400">{errorMsg}</p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scoring Session...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run Real-Time Prediction
                </>
              )}
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Live Inference Output"
            subtitle="Calibrated probability, intent tier, and top drivers"
          />

          {result ? (
            <div className="space-y-6">
              <ProbabilityGauge
                probability={result.booking_probability}
                tier={result.conversion_tier}
              />

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <span className="text-slate-400">Predicted Label</span>
                  <p className="mt-1 font-semibold text-slate-100">
                    {result.prediction_label === 1 ? "Will Complete (1)" : "Abandoned (0)"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <span className="text-slate-400">Inference Latency</span>
                  <p className="mt-1 font-mono font-semibold text-emerald-400">
                    {result.inference_latency_ms} ms
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Top Influencing Signals
                </h4>
                <div className="space-y-2">
                  {result.top_influencing_features.map((feat) => (
                    <div
                      key={feat.feature}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-slate-200">{feat.feature}</span>
                      <span
                        className={`flex items-center gap-1 font-semibold ${
                          feat.direction === "positive"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {feat.direction === "positive" ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {feat.importance_weight > 0 ? "+" : ""}
                        {feat.importance_weight.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center text-center text-sm text-slate-500">
              Adjust parameters on the left and click{" "}
              <span className="mx-1 text-slate-300">Run Real-Time Prediction</span>{" "}
              to inspect conversion probability.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
