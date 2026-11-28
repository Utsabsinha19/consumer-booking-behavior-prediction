"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusCircle, ShieldAlert, Webhook } from "lucide-react";
import {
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
import {
  createCampaignRule,
  fetchCampaignRules,
  fetchDriftReport,
} from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";

export default function GovernancePage() {
  const [tenantId, setTenantId] = useState("airline_default_prod");
  const [ruleName, setRuleName] = useState("Long-Haul Retargeting Offer");
  const [minProb, setMinProb] = useState(0.42);
  const [maxProb, setMaxProb] = useState(0.78);
  const [routeCat, setRouteCat] = useState("Long-Haul International");
  const [actionType, setActionType] = useState("retargeting_email_15m");
  const [webhookUrl, setWebhookUrl] = useState("https://crm.airline-partner.example/hooks/intent");

  const queryClient = useQueryClient();

  const { data: drift } = useQuery({
    queryKey: ["drift-report", tenantId],
    queryFn: () => fetchDriftReport(tenantId),
  });

  const { data: rules = [] } = useQuery({
    queryKey: ["campaign-rules", tenantId],
    queryFn: () => fetchCampaignRules(tenantId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createCampaignRule(
        {
          name: ruleName,
          min_probability: minProb,
          max_probability: maxProb,
          route_category: routeCat,
          action_type: actionType,
          webhook_url: webhookUrl,
        },
        tenantId
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaign-rules", tenantId] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            MLOps Drift Telemetry & Campaign Automation
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Monitor Population Stability Index (PSI ≥ 0.20) and configure tenant-isolated webhook triggers.
          </p>
        </div>

        <select
          value={tenantId}
          onChange={(e) => setTenantId(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200"
        >
          <option value="airline_default_prod">Tenant: airline_default_prod</option>
          <option value="airline_delta_prod">Tenant: airline_delta_prod</option>
          <option value="airline_apac_partner">Tenant: airline_apac_partner</option>
        </select>
      </div>

      {drift ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader
              title="Feature Drift Monitor (PSI & KS)"
              subtitle={`Overall Status: ${drift.overall_status} • Live Window: ${drift.live_sample_size} predictions`}
              action={
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Max PSI: {drift.max_psi.toFixed(4)}
                </span>
              }
            />
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={drift.features}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="feature" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 0.35]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                  />
                  <ReferenceLine y={0.2} stroke="#f59e0b" strokeDasharray="4 4" />
                  <ReferenceLine y={0.25} stroke="#ef4444" strokeDasharray="4 4" />
                  <Bar dataKey="psi_score" radius={[6, 6, 0, 0]}>
                    {drift.features.map((f, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          f.psi_score >= 0.25
                            ? "#ef4444"
                            : f.psi_score >= 0.2
                            ? "#f59e0b"
                            : "#3b82f6"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader
              title="KS Two-Sample & Distribution Diagnostics"
              subtitle="Compares live tenant feature distributions against 50k training baseline"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 uppercase text-slate-400">
                    <th className="py-2 pr-3">Feature</th>
                    <th className="py-2 px-3">PSI</th>
                    <th className="py-2 px-3">KS Stat</th>
                    <th className="py-2 px-3">Live vs Base Mean</th>
                    <th className="py-2 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {drift.features.map((f) => (
                    <tr key={f.feature}>
                      <td className="py-2.5 pr-3 font-mono text-slate-200">{f.feature}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{f.psi_score.toFixed(4)}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{f.ks_statistic.toFixed(4)}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">
                        {f.live_mean} / {f.baseline_mean}
                      </td>
                      <td className="py-2.5 pl-3">
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Campaign Automation Rule Builder"
            subtitle="Create tenant-isolated CRM/webhook triggers with immutable audit logging"
          />
          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block text-slate-300">Rule Name</label>
              <input
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-slate-300">Min Probability</label>
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  max={1}
                  value={minProb}
                  onChange={(e) => setMinProb(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Max Probability</label>
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  max={1}
                  value={maxProb}
                  onChange={(e) => setMaxProb(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-slate-300">Route Category</label>
                <select
                  value={routeCat}
                  onChange={(e) => setRouteCat(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                >
                  <option value="ANY">ANY</option>
                  <option value="Domestic">Domestic</option>
                  <option value="Regional">Regional</option>
                  <option value="Long-Haul International">Long-Haul International</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Action Type</label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                >
                  <option value="retargeting_email_15m">Retargeting Email (15m)</option>
                  <option value="dynamic_seat_discount">Dynamic Seat Discount</option>
                  <option value="urgency_banner_low_inventory">Urgency Banner</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-slate-300">Webhook URL</label>
              <input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>

            <button
              type="button"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {createMutation.isPending ? "Saving Rule..." : "Deploy Campaign Rule"}
            </button>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Active Tenant Campaign Rules"
            subtitle={`Scoped to ${tenantId}`}
          />
          {rules.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No campaign rules configured for {tenantId} yet. Create one on the left.
            </p>
          ) : (
            <div className="space-y-3">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-100">{r.name}</p>
                    <p className="mt-0.5 text-slate-400">
                      IF Prob ∈ [{r.min_probability.toFixed(2)}, {r.max_probability.toFixed(2)}] AND
                      Route = {r.route_category} → <span className="text-blue-400">{r.action_type}</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300">
                    <Webhook className="h-3 w-3" />
                    ACTIVE
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
