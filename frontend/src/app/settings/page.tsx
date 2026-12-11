"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Code2,
  Copy,
  CreditCard,
  KeyRound,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  createApiKey,
  fetchApiKeys,
  fetchUsageMetering,
  revokeApiKey,
} from "@/lib/api-client";
import { Card, CardHeader } from "@/components/ui/card";
import {
  ROLE_OPTIONS,
  TENANT_OPTIONS,
  useWorkspace,
} from "@/components/workspace-provider";

const MONTHLY_QUOTA_UNITS = 100_000;

export default function SettingsPage() {
  const { tenantId, setTenantId, role, userName, userEmail, openAuthModal } =
    useWorkspace();
  const queryClient = useQueryClient();

  const [keyName, setKeyName] = useState("Production Booking Checkout Service");
  const [keyRole, setKeyRole] = useState("Integration Engineer");
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [snippetTab, setSnippetTab] = useState<"curl" | "python" | "typescript">("curl");
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const { data: metering } = useQuery({
    queryKey: ["usage-metering", tenantId],
    queryFn: () => fetchUsageMetering(tenantId),
  });

  const { data: apiKeysData } = useQuery({
    queryKey: ["api-keys", tenantId],
    queryFn: () => fetchApiKeys(tenantId),
  });

  const createMutation = useMutation({
    mutationFn: () => createApiKey({ name: keyName, role: keyRole }, tenantId, role),
    onSuccess: (created) => {
      if (created.secret_key) setRevealedSecret(created.secret_key);
      queryClient.invalidateQueries({ queryKey: ["api-keys", tenantId] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (keyId: number) => revokeApiKey(keyId, tenantId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api-keys", tenantId] });
    },
  });

  const usedUnits = metering?.total_metered_units ?? 0;
  const quotaPct = Math.min(100, Math.round((usedUnits / MONTHLY_QUOTA_UNITS) * 1000) / 10);

  const snippets = {
    curl: `curl -X POST https://your-domain.vercel.app/api/v1/predict \\
  -H "Content-Type: application/json" \\
  -H "X-Tenant-ID: ${tenantId}" \\
  -H "X-API-Key: ${revealedSecret || "aero_live_xxxxxxxxxxxx"}" \\
  -d '{
    "customer_id": "pax_98421",
    "num_passengers": 2,
    "sales_channel": "Internet",
    "trip_type": "RoundTrip",
    "purchase_lead": 28,
    "length_of_stay": 7,
    "flight_hour": 14,
    "flight_day": "Fri",
    "route": "LHR-JFK",
    "booking_origin": "United Kingdom",
    "wants_extra_baggage": 1,
    "wants_preferred_seat": 1,
    "wants_in_flight_meals": 0,
    "flight_duration": 8.2,
    "threshold": 0.5
  }'`,
    python: `import requests

resp = requests.post(
    "https://your-domain.vercel.app/api/v1/predict",
    headers={
        "X-Tenant-ID": "${tenantId}",
        "X-API-Key": "${revealedSecret || "aero_live_xxxxxxxxxxxx"}",
    },
    json={
        "customer_id": "pax_98421",
        "num_passengers": 2,
        "sales_channel": "Internet",
        "trip_type": "RoundTrip",
        "purchase_lead": 28,
        "length_of_stay": 7,
        "flight_hour": 14,
        "flight_day": "Fri",
        "route": "LHR-JFK",
        "booking_origin": "United Kingdom",
        "wants_extra_baggage": 1,
        "wants_preferred_seat": 1,
        "wants_in_flight_meals": 0,
        "flight_duration": 8.2,
        "threshold": 0.5,
    },
    timeout=5,
)
print(resp.json())`,
    typescript: `const response = await fetch("https://your-domain.vercel.app/api/v1/predict", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Tenant-ID": "${tenantId}",
    "X-API-Key": "${revealedSecret || "aero_live_xxxxxxxxxxxx"}",
  },
  body: JSON.stringify({
    customer_id: "pax_98421",
    num_passengers: 2,
    sales_channel: "Internet",
    trip_type: "RoundTrip",
    purchase_lead: 28,
    length_of_stay: 7,
    flight_hour: 14,
    flight_day: "Fri",
    route: "LHR-JFK",
    booking_origin: "United Kingdom",
    wants_extra_baggage: 1,
    wants_preferred_seat: 1,
    wants_in_flight_meals: 0,
    flight_duration: 8.2,
    threshold: 0.5,
  }),
});
const prediction = await response.json();`,
  };

  const handleCopy = (text: string, which: "key" | "snippet") => {
    navigator.clipboard.writeText(text);
    if (which === "key") {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } else {
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
            Workspace Settings, Plan Quota &amp; API Keys
          </h2>
          <p className="mt-1 text-sm text-[#5c6660]">
            Manage multi-tenant credentials, monthly prediction quotas, and production SDK integration.
          </p>
        </div>

        <button
          type="button"
          onClick={openAuthModal}
          className="inline-flex items-center gap-2 rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-4 py-2 text-xs font-semibold text-[#1a211e] hover:bg-[#f7f4ed]"
        >
          <ShieldCheck className="h-4 w-4 text-[#1f5e5b]" />
          {userName} ({userEmail}) · Switch Role
        </button>
      </div>

      {/* Plan & Quota + Tenant Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Subscription Plan & Monthly Quota"
            subtitle={`Active tenant: ${tenantId}`}
          />
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f5e5b]/10 text-[#1f5e5b]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1a211e]">
                    {metering?.subscription_tier || "Enterprise Annual"}
                  </p>
                  <p className="text-xs text-[#5c6660]">
                    99.95% SLA · TreeSHAP + SSE Radar + RLS Isolation
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#e6f0ec] px-2.5 py-1 text-xs font-semibold text-[#2d6a4f]">
                Active
              </span>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#5c6660]">
                  Metered Prediction Units
                </span>
                <span className="font-mono font-semibold text-[#1a211e]">
                  {usedUnits.toLocaleString()} / {MONTHLY_QUOTA_UNITS.toLocaleString()} ({quotaPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ebe6dc]">
                <div
                  className="h-full rounded-full bg-[#1f5e5b] transition-all"
                  style={{ width: `${Math.max(2, quotaPct)}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-[#e4dfd5] bg-[#fcfbf8] p-2.5">
                  <p className="text-[11px] text-[#5c6660]">Avg Latency</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#1a211e]">
                    {metering?.avg_latency_ms?.toFixed(1) ?? "0.0"} ms
                  </p>
                </div>
                <div className="rounded-lg border border-[#e4dfd5] bg-[#fcfbf8] p-2.5">
                  <p className="text-[11px] text-[#5c6660]">Audit Rows</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#1a211e]">
                    {metering?.reconciliation?.audit_prediction_rows ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e4dfd5] bg-[#fcfbf8] p-2.5">
                  <p className="text-[11px] text-[#5c6660]">Est. Usage Bill</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#2d6a4f]">
                    ${metering?.reconciliation?.estimated_bill_usd?.toFixed(2) ?? "0.00"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Workspace Isolation & RBAC Policy"
            subtitle="Switch active airline tenant across all dashboards"
          />
          <div className="space-y-4 text-xs">
            <div>
              <label className="mb-1.5 block font-medium text-[#5c6660]">
                Active Airline Tenant
              </label>
              <select
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
              >
                {TENANT_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-3.5 text-[#5c6660]">
              <p className="font-semibold text-[#1a211e]">
                Current Session Role: <span className="text-[#1f5e5b]">{role}</span>
              </p>
              <p className="mt-1">
                API key creation and revocation require{" "}
                <span className="font-mono text-[#1a211e]">Administrator</span> or{" "}
                <span className="font-mono text-[#1a211e]">Integration Engineer</span>.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* API Keys */}
      <Card>
        <CardHeader
          title="Programmatic API Keys"
          subtitle="Generate workspace-scoped keys for real-time checkout & CRM integrations"
        />

        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="text"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="Key label (e.g. Booking Checkout Prod)"
            className="rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-xs text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
          />
          <select
            value={keyRole}
            onChange={(e) => setKeyRole(e.target.value)}
            className="rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-xs text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                Scope: {r}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || keyName.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1f5e5b] px-4 py-2 text-xs font-semibold text-[#fcfbf8] hover:bg-[#184b48] disabled:opacity-50"
          >
            <PlusCircle className="h-4 w-4" />
            {createMutation.isPending ? "Generating..." : "Generate API Key"}
          </button>
        </div>

        {createMutation.isError && (
          <div className="mb-4 rounded-xl border border-[#ecc9c5] bg-[#fbeceb] px-3 py-2 text-xs text-[#b44c43]">
            {(createMutation.error as Error).message}
          </div>
        )}

        {revealedSecret && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#b7d6c8] bg-[#eef6f2] p-3.5 text-xs">
            <div>
              <p className="font-semibold text-[#2d6a4f]">
                New API Key Created — Copy now (shown only once)
              </p>
              <p className="mt-1 font-mono text-[#1a211e]">{revealedSecret}</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(revealedSecret, "key")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2d6a4f] px-3 py-1.5 font-semibold text-[#fcfbf8]"
            >
              {copiedKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey ? "Copied" : "Copy Secret"}
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e4dfd5] text-[#5c6660]">
                <th className="py-2 pr-4 font-medium">Key Name</th>
                <th className="py-2 pr-4 font-medium">Prefix</th>
                <th className="py-2 pr-4 font-medium">Role Scope</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Created</th>
                <th className="py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ede8de]">
              {(apiKeysData?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#858e88]">
                    No API keys generated for this workspace yet. Click &ldquo;Generate API Key&rdquo; above.
                  </td>
                </tr>
              ) : (
                (apiKeysData?.items ?? []).map((k) => (
                  <tr key={k.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#1a211e]">
                      <span className="inline-flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-[#1f5e5b]" />
                        {k.name}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[#5c6660]">{k.key_prefix}</td>
                    <td className="py-2.5 pr-4 text-[#5c6660]">{k.role}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          k.is_active
                            ? "bg-[#e6f0ec] text-[#2d6a4f]"
                            : "bg-[#fbeceb] text-[#b44c43]"
                        }`}
                      >
                        {k.is_active ? "Active" : "Revoked"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-[#858e88]">
                      {k.created_at ? new Date(k.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      {k.is_active && (
                        <button
                          type="button"
                          onClick={() => revokeMutation.mutate(k.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#e5d2cf] bg-[#fbeceb] px-2.5 py-1 text-[11px] font-semibold text-[#b44c43] hover:bg-[#f6dcd9]"
                        >
                          <Trash2 className="h-3 w-3" />
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* SDK Snippets */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#1f5e5b]" />
            <div>
              <h3 className="text-sm font-semibold text-[#1a211e]">
                Developer Quickstart Snippets
              </h3>
              <p className="text-xs text-[#5c6660]">
                Pre-configured for workspace <span className="font-mono">{tenantId}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(["curl", "python", "typescript"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSnippetTab(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase ${
                  snippetTab === tab
                    ? "bg-[#1f5e5b] text-[#fcfbf8]"
                    : "bg-[#f0ece3] text-[#5c6660] hover:text-[#1a211e]"
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleCopy(snippets[snippetTab], "snippet")}
              className="ml-2 inline-flex items-center gap-1 rounded-lg border border-[#dfd9ce] bg-[#fcfbf8] px-3 py-1.5 text-xs font-medium text-[#1a211e] hover:bg-[#f7f4ed]"
            >
              {copiedSnippet ? <Check className="h-3.5 w-3.5 text-[#2d6a4f]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedSnippet ? "Copied" : "Copy"}
            </button>
          </div>
        </div>

        <pre className="overflow-x-auto rounded-xl border border-[#dfd9ce] bg-[#1a211e] p-4 font-mono text-xs leading-relaxed text-[#f6f4ef]">
          <code>{snippets[snippetTab]}</code>
        </pre>
      </Card>
    </div>
  );
}
