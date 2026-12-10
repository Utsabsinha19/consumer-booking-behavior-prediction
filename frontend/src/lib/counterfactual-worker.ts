"use client";

export interface CounterfactualInput {
  purchase_lead: number;
  flight_duration: number;
  num_passengers: number;
  sales_channel: string;
  wants_extra_baggage: number;
  wants_preferred_seat: number;
  wants_in_flight_meals: number;
}

export interface CounterfactualOutput {
  estimated_probability: number;
  ancillary_lift_pct: number;
  channel_lift_pct: number;
}

const WORKER_SCRIPT = `
self.onmessage = function(e) {
  var d = e.data;
  var score = -1.35;
  if (d.purchase_lead >= 5 && d.purchase_lead <= 40) score += 0.75;
  else if (d.purchase_lead > 150) score -= 1.15;
  var anc = Number(d.wants_extra_baggage) + Number(d.wants_preferred_seat) + Number(d.wants_in_flight_meals);
  score += anc * 0.48;
  if (d.sales_channel === "Direct" || d.sales_channel === "Mobile") score += 0.55;
  if (d.sales_channel === "Travel Agent") score -= 0.45;
  if (d.num_passengers >= 3) score += 0.35;
  if (d.flight_duration >= 3 && d.flight_duration <= 12) score += 0.25;
  var prob = 1 / (1 + Math.exp(-score));
  var baseNoAnc = 1 / (1 + Math.exp(-(score - anc * 0.48)));
  var directBoost = (d.sales_channel === "Direct" || d.sales_channel === "Mobile") ? 0 : (1 / (1 + Math.exp(-(score + 0.55))) - prob);
  self.postMessage({
    estimated_probability: Math.round(prob * 1000) / 1000,
    ancillary_lift_pct: Math.round((prob - baseNoAnc) * 1000) / 10,
    channel_lift_pct: Math.round(directBoost * 1000) / 10
  });
};
`;

export function runCounterfactualWorker(
  input: CounterfactualInput
): Promise<CounterfactualOutput> {
  return new Promise((resolve) => {
    if (typeof Worker === "undefined") {
      resolve({ estimated_probability: 0.5, ancillary_lift_pct: 0, channel_lift_pct: 0 });
      return;
    }
    const blob = new Blob([WORKER_SCRIPT], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    worker.onmessage = (ev: MessageEvent<CounterfactualOutput>) => {
      resolve(ev.data);
      worker.terminate();
      URL.revokeObjectURL(url);
    };
    worker.postMessage(input);
  });
}
