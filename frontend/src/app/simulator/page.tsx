"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowDownRight, ArrowUpRight, Cpu, Loader2, Sparkles } from "lucide-react";
import { predictSingleBooking } from "@/lib/api-client";
import { runCounterfactualWorker, type CounterfactualOutput } from "@/lib/counterfactual-worker";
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

const INPUT_CLASS =
  "w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-sm text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none";

export default function SimulatorPage() {
  const [result, setResult] = useState<SinglePredictionResponse | null>(null);
  const [counterfactual, setCounterfactual] = useState<CounterfactualOutput | null>(null);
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
  const salesChannel = watch("sales_channel");
  const extraBag = watch("wants_extra_baggage");
  const prefSeat = watch("wants_preferred_seat");
  const meals = watch("wants_in_flight_meals");
  const threshold = watch("threshold");

  useEffect(() => {
    runCounterfactualWorker({
      purchase_lead: purchaseLead,
      flight_duration: flightDuration,
      num_passengers: numPassengers,
      sales_channel: salesChannel,
      wants_extra_baggage: extraBag,
      wants_preferred_seat: prefSeat,
      wants_in_flight_meals: meals,
    }).then(setCounterfactual);
  }, [purchaseLead, flightDuration, numPassengers, salesChannel, extraBag, prefSeat, meals]);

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
        <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
          Single-Customer Scenario Simulator
        </h2>
        <p className="mt-1 text-sm text-[#5c6660]">
          Adjust behavioral, itinerary, and ancillary parameters to score real-time booking completion intent with TreeSHAP attribution.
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
                <label className="mb-1 block text-xs font-medium text-[#5c6660]">
                  Customer ID
                </label>
                <input {...register("customer_id")} className={INPUT_CLASS} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5c6660]">
                  Sales Channel
                </label>
                <select {...register("sales_channel")} className={INPUT_CLASS}>
                  <option value="Internet">Internet</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Direct">Direct</option>
                  <option value="Travel Agent">Travel Agent</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5c6660]">
                  Trip Type
                </label>
                <select {...register("trip_type")} className={INPUT_CLASS}>
                  <option value="RoundTrip">RoundTrip</option>
                  <option value="OneWay">OneWay</option>
                  <option value="CircleTrip">CircleTrip</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5c6660]">
                  Route (IATA Pair)
                </label>
                <input {...register("route")} className={`${INPUT_CLASS} uppercase`} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5c6660]">
                  Flight Day
                </label>
                <select {...register("flight_day")} className={INPUT_CLASS}>
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5c6660]">
                  Flight Hour (0-23)
                </label>
                <input type="number" min={0} max={23} {...register("flight_hour")} className={INPUT_CLASS} />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#e4dfd5] bg-[#f4f1ea] p-4">
              <div>
                <div className="mb-1 flex justify-between text-xs font-medium text-[#5c6660]">
                  <span>Purchase Lead Time</span>
                  <span className="font-mono font-semibold text-[#1f5e5b]">{purchaseLead} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={365}
                  value={purchaseLead}
                  onChange={(e) => setValue("purchase_lead", Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-medium text-[#5c6660]">
                  <span>Flight Duration</span>
                  <span className="font-mono font-semibold text-[#1f5e5b]">{flightDuration} hrs</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={flightDuration}
                  onChange={(e) => setValue("flight_duration", Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-medium text-[#5c6660]">
                  <span>Passengers</span>
                  <span className="font-mono font-semibold text-[#1f5e5b]">{numPassengers}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={9}
                  value={numPassengers}
                  onChange={(e) => setValue("num_passengers", Number(e.target.value))}
                  className="w-full"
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
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] px-3 py-2.5 text-xs font-medium text-[#1a211e]"
                >
                  <span>{item.label}</span>
                  <select
                    {...register(item.name as keyof SimulatorFormValues)}
                    className="rounded border border-[#dfd9ce] bg-[#fcfbf8] px-2 py-1 text-xs text-[#1a211e]"
                  >
                    <option value={1}>Yes</option>
                    <option value={0}>No</option>
                  </select>
                </label>
              ))}
            </div>

            <div className="rounded-xl border border-[#e4dfd5] bg-[#f4f1ea] p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#5c6660]">
                <span>Commercial Decision Stance</span>
                <span className="font-mono font-semibold text-[#1f5e5b]">Cutoff: {threshold.toFixed(2)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { label: "High-Recall (0.42)", val: 0.42 },
                  { label: "Balanced (0.50)", val: 0.50 },
                  { label: "High-Precision (0.78)", val: 0.78 },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setValue("threshold", s.val)}
                    className={`rounded-lg border px-2.5 py-1.5 font-medium transition ${
                      Math.abs(threshold - s.val) < 0.01
                        ? "border-[#1f5e5b] bg-[#1f5e5b] text-[#fcfbf8]"
                        : "border-[#dfd9ce] bg-[#fcfbf8] text-[#5c6660] hover:text-[#1a211e]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {counterfactual ? (
              <div className="flex items-center justify-between rounded-xl border border-[#c3dad8] bg-[#e9f2f1] px-3.5 py-2.5 text-xs text-[#1f5e5b]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Cpu className="h-3.5 w-3.5" />
                  Web Worker Counterfactual Preview
                </span>
                <span className="font-mono font-semibold">
                  Est. {(counterfactual.estimated_probability * 100).toFixed(1)}% (Ancillary Lift: +
                  {counterfactual.ancillary_lift_pct.toFixed(1)}%)
                </span>
              </div>
            ) : null}

            {errorMsg ? <p className="text-xs text-[#b44c43]">{errorMsg}</p> : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f5e5b] px-4 py-2.5 text-sm font-semibold text-[#fcfbf8] transition hover:bg-[#184b48] disabled:opacity-60"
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
            subtitle="Calibrated probability, intent tier, and exact TreeSHAP drivers"
          />

          {result ? (
            <div className="space-y-6">
              <ProbabilityGauge
                probability={result.booking_probability}
                tier={result.conversion_tier}
              />

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#e4dfd5] bg-[#f4f1ea] p-3">
                  <span className="text-[#5c6660]">Predicted Label</span>
                  <p className="mt-1 font-semibold text-[#1a211e]">
                    {result.prediction_label === 1 ? "Will Complete (1)" : "Abandoned (0)"}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e4dfd5] bg-[#f4f1ea] p-3">
                  <span className="text-[#5c6660]">Inference Latency</span>
                  <p className="mt-1 font-mono font-semibold text-[#2d6a4f]">
                    {result.inference_latency_ms} ms
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5c6660]">
                  Top TreeSHAP Signals
                </h4>
                <div className="space-y-2">
                  {result.top_influencing_features.map((feat) => (
                    <div
                      key={feat.feature}
                      className="flex items-center justify-between rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-[#1a211e]">{feat.feature}</span>
                      <span
                        className={`flex items-center gap-1 font-mono font-semibold ${
                          feat.direction === "positive"
                            ? "text-[#2d6a4f]"
                            : "text-[#b44c43]"
                        }`}
                      >
                        {feat.direction === "positive" ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {feat.importance_weight > 0 ? "+" : ""}
                        {feat.importance_weight.toFixed(3)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center text-center text-sm text-[#5c6660]">
              Adjust parameters on the left and click{" "}
              <span className="mx-1 font-semibold text-[#1f5e5b]">Run Real-Time Prediction</span>{" "}
              to inspect conversion probability.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
