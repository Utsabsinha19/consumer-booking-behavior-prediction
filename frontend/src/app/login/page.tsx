"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, KeyRound, LogIn, Plane, ShieldCheck, Sparkles } from "lucide-react";
import {
  ROLE_OPTIONS,
  TENANT_OPTIONS,
  useWorkspace,
  type WorkspaceRole,
} from "@/components/workspace-provider";
import { Card } from "@/components/ui/card";

const DEMO_PERSONAS: Array<{
  title: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  tenantId: string;
  desc: string;
}> = [
  {
    title: "Airline Admin (Flagship)",
    name: "Elena Rostova",
    email: "elena.rostova@aeroglobal.io",
    role: "Administrator",
    tenantId: "airline_default_prod",
    desc: "Full access to API keys, campaign deployment, and governance.",
  },
  {
    title: "Revenue Manager (Delta)",
    name: "Marcus Vance",
    email: "mvance@delta-partner.io",
    role: "Revenue Manager",
    tenantId: "airline_delta_prod",
    desc: "Scenario simulation, conversion tiers, and campaign rules.",
  },
  {
    title: "Executive Viewer (APAC)",
    name: "Kenji Sato",
    email: "ksato@apac-alliance.io",
    role: "Executive Viewer",
    tenantId: "airline_apac_partner",
    desc: "Read-only model performance, scorecard, and drift telemetry.",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useWorkspace();

  const [name, setName] = useState("Client Evaluator");
  const [email, setEmail] = useState("ops@aeroglobal.io");
  const [role, setRole] = useState<WorkspaceRole>("Administrator");
  const [tenantId, setTenantId] = useState("airline_default_prod");
  const [submitting, setSubmitting] = useState(false);

  const handleEnter = async (
    targetName: string,
    targetEmail: string,
    targetRole: WorkspaceRole,
    targetTenant: string
  ) => {
    setSubmitting(true);
    await signIn(targetName, targetEmail, targetRole, targetTenant);
    setSubmitting(false);
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-4xl py-6">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1f5e5b]/10 text-[#1f5e5b] ring-1 ring-[#1f5e5b]/20">
          <Plane className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[#1a211e]">
          Sign In to AeroIntent Intelligence
        </h1>
        <p className="mt-2 text-sm text-[#5c6660]">
          Authenticate with a signed JWT workspace session to switch airline tenants and RBAC roles.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#1f5e5b]" />
            <h2 className="text-sm font-semibold text-[#1a211e]">
              Enterprise Workspace Sign-In
            </h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleEnter(name, email, role, tenantId);
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="mb-1 block font-medium text-[#5c6660]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-[#5c6660]">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 font-medium text-[#5c6660]">
                <Building2 className="h-3.5 w-3.5 text-[#1f5e5b]" />
                Airline Tenant Workspace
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

            <div>
              <label className="mb-1 flex items-center gap-1 font-medium text-[#5c6660]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1f5e5b]" />
                RBAC Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as WorkspaceRole)}
                className="w-full rounded-lg border border-[#dfd9ce] bg-[#f7f4ed] px-3 py-2 text-[#1a211e] focus:border-[#1f5e5b] focus:outline-none"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f5e5b] px-4 py-2.5 text-xs font-semibold text-[#fcfbf8] hover:bg-[#184b48] disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? "Issuing JWT Session..." : "Sign In & Enter Platform"}
            </button>
          </form>
        </Card>

        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#5c6660]">
            <Sparkles className="h-3.5 w-3.5 text-[#1f5e5b]" />
            One-Click Client Demo Personas
          </div>

          {DEMO_PERSONAS.map((p) => (
            <button
              key={p.email}
              type="button"
              disabled={submitting}
              onClick={() => void handleEnter(p.name, p.email, p.role, p.tenantId)}
              className="w-full rounded-2xl border border-[#e4dfd5] bg-[#fcfbf8] p-4 text-left transition hover:border-[#1f5e5b]/50 hover:bg-[#f7f4ed]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#1a211e]">{p.title}</p>
                <span className="rounded-full bg-[#e6f0ec] px-2.5 py-0.5 text-[11px] font-semibold text-[#1f5e5b]">
                  {p.role}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#5c6660]">{p.desc}</p>
              <p className="mt-2 font-mono text-[11px] text-[#858e88]">
                {p.email} · {p.tenantId}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
