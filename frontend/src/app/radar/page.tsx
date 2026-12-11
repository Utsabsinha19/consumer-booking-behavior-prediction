"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Pause, Play, Radio, Zap } from "lucide-react";
import { getLiveRadarUrl } from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import { useWorkspace } from "@/components/workspace-provider";
import type { DriftWarningEvent, LiveRadarEvent } from "@/types/prediction";

export default function LiveRadarPage() {
  const { tenantId, setTenantId } = useWorkspace();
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
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[#1a211e]">
            <Radio className={`h-6 w-6 ${streaming ? "animate-pulse text-[#2d6a4f]" : "text-[#858e88]"}`} />
            Live Conversion Radar (SSE)
          </h2>
          <p className="mt-1 text-sm text-[#5c6660]">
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
            className="rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-3 py-2 text-xs font-medium text-[#1a211e]"
          >
            <option value="airline_default_prod">Tenant: airline_default_prod</option>
            <option value="airline_delta_prod">Tenant: airline_delta_prod</option>
            <option value="airline_apac_partner">Tenant: airline_apac_partner</option>
          </select>

          <button
            type="button"
            onClick={() => setStreaming((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f5e5b] px-3.5 py-2 text-xs font-semibold text-[#fcfbf8] hover:bg-[#184b48]"
          >
            {streaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {streaming ? "Pause Stream" : "Resume Stream"}
          </button>
        </div>
      </div>

      {driftWarning ? (
        <Card className="border-[#ebd6b5] bg-[#fbf3e6]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-[#9a6220]" />
            <div className="text-xs">
              <p className="font-semibold text-[#9a6220]">
                Drift Anomaly Warning: {driftWarning.feature} (PSI = {driftWarning.psi_score})
              </p>
              <p className="mt-0.5 text-[#7d511c]">
                Status: {driftWarning.status} • Recommended Action: {driftWarning.recommended_action}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <span className="text-xs uppercase tracking-wider text-[#5c6660]">Events Captured</span>
          <p className="mt-1 text-2xl font-bold text-[#1a211e]">{events.length}</p>
        </Card>
        <Card>
          <span className="text-xs uppercase tracking-wider text-[#5c6660]">High-Intent Carts (≥80%)</span>
          <p className="mt-1 text-2xl font-bold text-[#2d6a4f]">{highIntentCount}</p>
        </Card>
        <Card>
          <span className="text-xs uppercase tracking-wider text-[#5c6660]">Latest Inference Latency</span>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1f5e5b]">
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
              <tr className="border-b border-[#e4dfd5] uppercase text-[#5c6660]">
                <th className="py-2.5 pr-4">Session ID</th>
                <th className="py-2.5 px-4">Route</th>
                <th className="py-2.5 px-4">Probability</th>
                <th className="py-2.5 px-4">Top TreeSHAP Driver</th>
                <th className="py-2.5 px-4">Latency</th>
                <th className="py-2.5 pl-4">Action Dispatched</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeeae1]">
              {events.map((ev) => {
                const high = ev.probability >= 0.8;
                return (
                  <tr
                    key={`${ev.session_id}-${ev.timestamp}`}
                    className={high ? "bg-[#e8f3ec]/60" : "hover:bg-[#f4f1ea]"}
                  >
                    <td className="py-2.5 pr-4 font-mono text-[#5c6660]">{ev.session_id}</td>
                    <td className="py-2.5 px-4 font-semibold text-[#1a211e]">{ev.route}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono font-semibold ${
                          high
                            ? "bg-[#e8f3ec] text-[#2d6a4f]"
                            : ev.probability >= 0.45
                            ? "bg-[#fbf3e6] text-[#9a6220]"
                            : "bg-[#f0ece3] text-[#5c6660]"
                        }`}
                      >
                        {high ? <Zap className="h-3 w-3" /> : null}
                        {(ev.probability * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#1a211e]">{ev.top_driver}</td>
                    <td className="py-2.5 px-4 font-mono text-[#5c6660]">{ev.latency_ms} ms</td>
                    <td className="py-2.5 pl-4 font-mono text-[#1f5e5b]">{ev.action_dispatched}</td>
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
