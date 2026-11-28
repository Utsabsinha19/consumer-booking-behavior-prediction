"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Pause, Play, Radio, Zap } from "lucide-react";
import { getLiveRadarUrl } from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import type { DriftWarningEvent, LiveRadarEvent } from "@/types/prediction";

export default function LiveRadarPage() {
  const [tenantId, setTenantId] = useState("airline_default_prod");
  const [streaming, setStreaming] = useState(true);
  const [events, setEvents] = useState<LiveRadarEvent[]>([]);
  const [driftWarning, setDriftWarning] = useState<DriftWarningEvent | null>(null);

  useEffect(() => {
    if (!streaming) return;

    const es = new EventSource(getLiveRadarUrl(tenantId));

    es.addEventListener("booking_intent_evaluated", (e) => {
      const parsed = JSON.parse((e as MessageEvent).data) as LiveRadarEvent;
      setEvents((prev) => [parsed, ...prev].slice(0, 25));
    });

    es.addEventListener("drift_anomaly_warning", (e) => {
      const parsed = JSON.parse((e as MessageEvent).data) as DriftWarningEvent;
      setDriftWarning(parsed);
    });

    es.onerror = () => {
      es.close();
      setStreaming(false);
    };

    return () => {
      es.close();
    };
  }, [streaming, tenantId]);

  const highIntentCount = events.filter((e) => e.probability >= 0.8).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white">
            <Radio className={`h-6 w-6 ${streaming ? "animate-pulse text-emerald-400" : "text-slate-400"}`} />
            Live Conversion Radar (SSE)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Real-time Server-Sent Events waterfall scoring active passenger search sessions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={tenantId}
            onChange={(e) => {
              setEvents([]);
              setDriftWarning(null);
              setTenantId(e.target.value);
            }}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200"
          >
            <option value="airline_default_prod">Tenant: airline_default_prod</option>
            <option value="airline_delta_prod">Tenant: airline_delta_prod</option>
            <option value="airline_apac_partner">Tenant: airline_apac_partner</option>
          </select>

          <button
            type="button"
            onClick={() => setStreaming((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            {streaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {streaming ? "Pause Stream" : "Resume Stream"}
          </button>
        </div>
      </div>

      {driftWarning ? (
        <Card className="border-amber-500/40 bg-amber-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-400" />
            <div className="text-xs">
              <p className="font-semibold text-amber-300">
                Drift Anomaly Warning: {driftWarning.feature} (PSI = {driftWarning.psi_score})
              </p>
              <p className="mt-0.5 text-amber-200/80">
                Status: {driftWarning.status} • Recommended Action: {driftWarning.recommended_action}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <span className="text-xs uppercase tracking-wider text-slate-400">Events Captured</span>
          <p className="mt-1 text-2xl font-bold text-white">{events.length}</p>
        </Card>
        <Card>
          <span className="text-xs uppercase tracking-wider text-slate-400">High-Intent Carts (≥80%)</span>
          <p className="mt-1 text-2xl font-bold text-emerald-400">{highIntentCount}</p>
        </Card>
        <Card>
          <span className="text-xs uppercase tracking-wider text-slate-400">Latest Inference Latency</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-400">
            {events[0] ? `${events[0].latency_ms} ms` : "—"}
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Streaming Session Intent Waterfall"
          subtitle="Sessions ≥80% probability automatically highlight and dispatch promotional triggers"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 uppercase text-slate-400">
                <th className="py-2.5 pr-4">Session ID</th>
                <th className="py-2.5 px-4">Route</th>
                <th className="py-2.5 px-4">Probability</th>
                <th className="py-2.5 px-4">Top TreeSHAP Driver</th>
                <th className="py-2.5 px-4">Latency</th>
                <th className="py-2.5 pl-4">Action Dispatched</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {events.map((ev) => {
                const high = ev.probability >= 0.8;
                return (
                  <tr
                    key={`${ev.session_id}-${ev.timestamp}`}
                    className={high ? "bg-emerald-950/20" : "hover:bg-slate-800/30"}
                  >
                    <td className="py-2.5 pr-4 font-mono text-slate-300">{ev.session_id}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-100">{ev.route}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono font-semibold ${
                          high
                            ? "bg-emerald-500/20 text-emerald-300"
                            : ev.probability >= 0.45
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {high ? <Zap className="h-3 w-3" /> : null}
                        {(ev.probability * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">{ev.top_driver}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-400">{ev.latency_ms} ms</td>
                    <td className="py-2.5 pl-4 font-mono text-blue-300">{ev.action_dispatched}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
