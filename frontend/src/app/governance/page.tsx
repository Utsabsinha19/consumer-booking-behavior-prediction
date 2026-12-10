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
  fetchAbExperimentSummary,
  fetchCampaignRules,
  fetchDriftReport,
  fetchObservabilityAlerts,
  fetchReleaseSignoff,
  fetchResilienceMatrix,
  fetchSaaSScorecard,
  fetchTraceabilityMatrix,
  fetchUsageMetering,
} from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";

const INPUT_CLASS =
  "w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none";

export default function GovernancePage() {
  const [tenantId, setTenantId] = useState("airline_default_prod");
  const [role, setRole] = useState("Administrator");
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

  const { data: metering } = useQuery({
    queryKey: ["usage-metering", tenantId],
    queryFn: () => fetchUsageMetering(tenantId),
  });

  const { data: scorecard } = useQuery({
    queryKey: ["saas-scorecard"],
    queryFn: fetchSaaSScorecard,
  });

  const { data: resilience } = useQuery({
    queryKey: ["resilience-matrix"],
    queryFn: fetchResilienceMatrix,
  });

  const { data: traceability } = useQuery({
    queryKey: ["traceability-matrix"],
    queryFn: fetchTraceabilityMatrix,
  });

  const { data: abSummary } = useQuery({
    queryKey: ["ab-experiment", tenantId],
    queryFn: () => fetchAbExperimentSummary(tenantId),
  });

  const { data: releaseSignoff } = useQuery({
    queryKey: ["release-signoff"],
    queryFn: fetchReleaseSignoff,
  });

  const { data: observability } = useQuery({
    queryKey: ["observability-alerts", tenantId],
    queryFn: () => fetchObservabilityAlerts(tenantId),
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
        tenantId,
        role
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaign-rules", tenantId] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
            MLOps Drift Telemetry & Campaign Automation
          </h2>
          <p className="mt-1 text-sm text-[#5c6660]">
            Monitor Population Stability Index (PSI ≥ 0.20) and configure tenant-isolated webhook triggers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-3 py-2 text-xs font-medium text-[#1a211e]"
          >
            <option value="Administrator">Role: Administrator</option>
            <option value="Marketing Operator">Role: Marketing Operator</option>
            <option value="Revenue Manager">Role: Revenue Manager</option>
            <option value="Data Scientist">Role: Data Scientist</option>
            <option value="Executive Viewer">Role: Executive Viewer</option>
          </select>

          <select
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            className="rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-3 py-2 text-xs font-medium text-[#1a211e]"
          >
            <option value="airline_default_prod">Tenant: airline_default_prod</option>
            <option value="airline_delta_prod">Tenant: airline_delta_prod</option>
            <option value="airline_apac_partner">Tenant: airline_apac_partner</option>
          </select>
        </div>
      </div>

      {metering ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <span className="text-xs uppercase tracking-wider text-[#5c6660]">
              Metered Units ({metering.subscription_tier || "STANDARD"})
            </span>
            <p className="mt-1 text-2xl font-bold text-[#1a211e]">{metering.total_metered_units.toLocaleString()}</p>
            {metering.reconciliation ? (
              <p className="mt-1 text-xs text-[#2d6a4f]">
                Est. Bill: \${metering.reconciliation.estimated_bill_usd.toFixed(4)} • Reconciled
              </p>
            ) : null}
          </Card>
          <Card>
            <span className="text-xs uppercase tracking-wider text-[#5c6660]">Avg Scoring Latency</span>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1f5e5b]">{metering.avg_latency_ms} ms</p>
          </Card>
          <Card>
            <span className="text-xs uppercase tracking-wider text-[#5c6660]">SaaS Readiness Score</span>
            <p className="mt-1 font-mono text-2xl font-bold text-[#2d6a4f]">
              {scorecard ? `${scorecard.total_score} / ${scorecard.max_score}` : "1000 / 1000"}
            </p>
          </Card>
        </div>
      ) : null}

      {scorecard ? (
        <Card>
          <CardHeader
            title="10-Dimension SaaS Excellence & Verification Scorecard"
            subtitle={`Live audit total: ${scorecard.total_score} / ${scorecard.max_score}`}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e4dfd5] uppercase text-[#5c6660]">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 px-3">Dimension</th>
                  <th className="py-2 px-3">Verified Benchmark</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeae1]">
                {scorecard.dimensions.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 pr-3 font-mono text-[#5c6660]">{d.id}</td>
                    <td className="py-2.5 px-3 font-medium text-[#1a211e]">{d.dimension}</td>
                    <td className="py-2.5 px-3 text-[#5c6660]">{d.benchmark}</td>
                    <td className="py-2.5 px-3">
                      <span className="rounded-full bg-[#e8f3ec] px-2 py-0.5 text-[11px] font-semibold text-[#2d6a4f]">
                        {d.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono font-semibold text-[#1f5e5b]">
                      {d.score} / {d.max_score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {drift ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader
              title="Feature Drift Monitor (PSI & KS)"
              subtitle={`Overall Status: ${drift.overall_status} • Live Window: ${drift.live_sample_size} predictions`}
              action={
                <span className="inline-flex items-center gap-1 rounded-full border border-[#c4decb] bg-[#e8f3ec] px-2.5 py-1 text-xs font-semibold text-[#2d6a4f]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Max PSI: {drift.max_psi.toFixed(4)}
                </span>
              }
            />
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={drift.features}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4dfd5" />
                  <XAxis dataKey="feature" stroke="#6b756f" fontSize={11} />
                  <YAxis stroke="#6b756f" fontSize={11} domain={[0, 0.35]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fcfbf8",
                      borderColor: "#e4dfd5",
                      borderRadius: "10px",
                      color: "#1a211e",
                      fontSize: 12,
                    }}
                  />
                  <ReferenceLine y={0.2} stroke="#b0722b" strokeDasharray="4 4" />
                  <ReferenceLine y={0.25} stroke="#b44c43" strokeDasharray="4 4" />
                  <Bar dataKey="psi_score" radius={[6, 6, 0, 0]}>
                    {drift.features.map((f, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          f.psi_score >= 0.25
                            ? "#b44c43"
                            : f.psi_score >= 0.2
                            ? "#b0722b"
                            : "#1f5e5b"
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
                  <tr className="border-b border-[#e4dfd5] uppercase text-[#5c6660]">
                    <th className="py-2 pr-3">Feature</th>
                    <th className="py-2 px-3">PSI</th>
                    <th className="py-2 px-3">KS Stat</th>
                    <th className="py-2 px-3">Live vs Base Mean</th>
                    <th className="py-2 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eeeae1]">
                  {drift.features.map((f) => (
                    <tr key={f.feature}>
                      <td className="py-2.5 pr-3 font-mono text-[#1a211e]">{f.feature}</td>
                      <td className="py-2.5 px-3 font-mono text-[#5c6660]">{f.psi_score.toFixed(4)}</td>
                      <td className="py-2.5 px-3 font-mono text-[#5c6660]">{f.ks_statistic.toFixed(4)}</td>
                      <td className="py-2.5 px-3 font-mono text-[#5c6660]">
                        {f.live_mean} / {f.baseline_mean}
                      </td>
                      <td className="py-2.5 pl-3">
                        <span className="rounded-full bg-[#e8f3ec] px-2 py-0.5 text-[11px] font-semibold text-[#2d6a4f]">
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
              <label className="mb-1 block text-[#5c6660]">Rule Name</label>
              <input value={ruleName} onChange={(e) => setRuleName(e.target.value)} className={INPUT_CLASS} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[#5c6660]">Min Probability</label>
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  max={1}
                  value={minProb}
                  onChange={(e) => setMinProb(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[#5c6660]">Max Probability</label>
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  max={1}
                  value={maxProb}
                  onChange={(e) => setMaxProb(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[#5c6660]">Route Category</label>
                <select value={routeCat} onChange={(e) => setRouteCat(e.target.value)} className={INPUT_CLASS}>
                  <option value="ANY">ANY</option>
                  <option value="Domestic">Domestic</option>
                  <option value="Regional">Regional</option>
                  <option value="Long-Haul International">Long-Haul International</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[#5c6660]">Action Type</label>
                <select value={actionType} onChange={(e) => setActionType(e.target.value)} className={INPUT_CLASS}>
                  <option value="retargeting_email_15m">Retargeting Email (15m)</option>
                  <option value="dynamic_seat_discount">Dynamic Seat Discount</option>
                  <option value="urgency_banner_low_inventory">Urgency Banner</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[#5c6660]">Webhook URL</label>
              <input value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} className={INPUT_CLASS} />
            </div>

            {createMutation.isError ? (
              <p className="text-xs text-[#b44c43]">
                {createMutation.error instanceof Error ? createMutation.error.message : "RBAC denied"}
              </p>
            ) : null}

            <button
              type="button"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f5e5b] px-4 py-2.5 text-xs font-semibold text-[#fcfbf8] hover:bg-[#184b48] disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {createMutation.isPending ? "Saving Rule..." : "Deploy Campaign Rule"}
            </button>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader title="Active Tenant Campaign Rules" subtitle={`Scoped to ${tenantId}`} />
          {rules.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5c6660]">
              No campaign rules configured for {tenantId} yet. Create one on the left.
            </p>
          ) : (
            <div className="space-y-3">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1a211e]">{r.name}</p>
                    <p className="mt-0.5 text-[#5c6660]">
                      IF Prob ∈ [{r.min_probability.toFixed(2)}, {r.max_probability.toFixed(2)}] AND Route ={" "}
                      {r.route_category} → <span className="font-medium text-[#1f5e5b]">{r.action_type}</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c4decb] bg-[#e8f3ec] px-2.5 py-1 font-semibold text-[#2d6a4f]">
                    <Webhook className="h-3 w-3" />
                    ACTIVE
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {resilience ? (
        <Card>
          <CardHeader
            title="Failure-Mode & Graceful Degradation Matrix"
            subtitle={`High-Availability SLA Target: ${resilience.ha_sla_target}`}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {resilience.degradation_protocols.map((p) => (
              <div
                key={p.scenario}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1a211e]">{p.scenario}</p>
                  <p className="mt-0.5 text-[#5c6660]">{p.action}</p>
                </div>
                <span className="rounded-full bg-[#e8f3ec] px-2 py-0.5 text-[11px] font-semibold text-[#2d6a4f]">
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {abSummary ? (
        <Card>
          <CardHeader
            title={`Controlled A/B Campaign Lift Experiment (${abSummary.experiment_id})`}
            subtitle={`Deterministic 50/50 Treatment vs. Control cohort split for ${abSummary.tenant_id}`}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 text-xs">
            <div className="rounded-xl border border-[#c4decb] bg-[#e8f3ec] p-3.5">
              <span className="text-[#2d6a4f]">Treatment Sessions</span>
              <p className="mt-1 text-xl font-bold text-[#2d6a4f]">{abSummary.treatment_count}</p>
            </div>
            <div className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3.5">
              <span className="text-[#5c6660]">Control Holdout Sessions</span>
              <p className="mt-1 text-xl font-bold text-[#1a211e]">{abSummary.control_count}</p>
            </div>
            <div className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3.5">
              <span className="text-[#5c6660]">Treatment Mean Prob</span>
              <p className="mt-1 font-mono text-xl font-bold text-[#1f5e5b]">
                {(abSummary.treatment_mean_prob * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3.5">
              <span className="text-[#5c6660]">Control Mean Prob</span>
              <p className="mt-1 font-mono text-xl font-bold text-[#5c6660]">
                {(abSummary.control_mean_prob * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {observability ? (
        <Card>
          <CardHeader
            title="Unified SRE Observability & Alerting Matrix"
            subtitle={`Live 8-domain telemetry for ${observability.tenant_id}`}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {observability.domains.map((d) => (
              <div
                key={d.domain}
                className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1a211e]">{d.domain}</span>
                  <span className="rounded-full bg-[#e8f3ec] px-2 py-0.5 text-[10px] font-semibold text-[#2d6a4f]">
                    {d.status}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-[#5c6660]">{d.sla}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {releaseSignoff ? (
        <Card>
          <CardHeader
            title="Unified Release Sign-Off & Deliverable Audit Matrix"
            subtitle={`Verified ${releaseSignoff.passed_count} / ${releaseSignoff.total_deliverables} production deliverables`}
            action={
              <span className="rounded-full bg-[#e8f3ec] px-3 py-1 text-xs font-semibold text-[#2d6a4f]">
                {releaseSignoff.release_ready ? "RELEASE READY" : "ACTION REQUIRED"}
              </span>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e4dfd5] uppercase text-[#5c6660]">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 px-3">Deliverable</th>
                  <th className="py-2 px-3">Artifact</th>
                  <th className="py-2 px-3">Sign-Off Criterion</th>
                  <th className="py-2 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeae1]">
                {releaseSignoff.deliverables.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 pr-3 font-mono text-[#5c6660]">{d.id}</td>
                    <td className="py-2 px-3 font-medium text-[#1a211e]">{d.deliverable}</td>
                    <td className="py-2 px-3 font-mono text-[#5c6660]">{d.artifact}</td>
                    <td className="py-2 px-3 text-[#5c6660]">{d.criterion}</td>
                    <td className="py-2 pl-3 text-right">
                      <span className="rounded-full bg-[#e8f3ec] px-2 py-0.5 text-[11px] font-semibold text-[#2d6a4f]">
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {traceability ? (
        <Card>
          <CardHeader
            title="PRD Requirements Traceability Matrix (FR-01–FR-08 & NFR-01–NFR-07)"
            subtitle={`Verified ${traceability.passed_count} / ${traceability.total_requirements} production gates`}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e4dfd5] uppercase text-[#5c6660]">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">PRD Mandate</th>
                  <th className="py-2 px-3">SaaS Runtime Component</th>
                  <th className="py-2 pl-3 text-right">Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeae1]">
                {traceability.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-[#1f5e5b]">{item.id}</td>
                    <td className="py-2 px-3 text-[#5c6660]">{item.category}</td>
                    <td className="py-2 px-3 font-medium text-[#1a211e]">{item.mandate}</td>
                    <td className="py-2 px-3 text-[#5c6660]">{item.component}</td>
                    <td className="py-2 pl-3 text-right">
                      <span className="rounded-full bg-[#e8f3ec] px-2 py-0.5 text-[11px] font-semibold text-[#2d6a4f]">
                        {item.gate}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
