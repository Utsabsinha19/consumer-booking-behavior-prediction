import Link from "next/link";
import { Cpu, Database, Gauge, KeyRound, Layers, ShieldCheck } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";

export default function DocsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1a211e]">
            Client Handoff &amp; Architecture One-Pager
          </h2>
          <p className="mt-1 text-sm text-[#5c6660]">
            Technical overview, ML pipeline specification, API contract, and production deployment checklist.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f5e5b] px-4 py-2 text-xs font-semibold text-[#fcfbf8] hover:bg-[#184b48]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Manage API Keys
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-4 py-2 text-xs font-semibold text-[#1a211e] hover:bg-[#f7f4ed]"
          >
            Switch Persona
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1f5e5b]">
            <Cpu className="h-4 w-4" />
            ML Pipeline
          </div>
          <p className="mt-2 text-sm font-semibold text-[#1a211e]">
            Gradient Boosted Classifier + TreeSHAP
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5c6660]">
            Trained with fold-isolated SMOTE and Stratified 5-Fold GridSearchCV. Outputs calibrated booking probability, conversion tier, and per-session SHAP drivers.
          </p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2d6a4f]">
            <Gauge className="h-4 w-4" />
            Latency &amp; SLA
          </div>
          <p className="mt-2 text-sm font-semibold text-[#1a211e]">
            Sub-100ms Real-Time Scoring
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5c6660]">
            Single-session inference via <span className="font-mono">/api/v1/predict</span>, live SSE waterfall on <span className="font-mono">/radar</span>, and async CSV scoring up to 50,000 rows on <span className="font-mono">/batch</span>.
          </p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#b0722b]">
            <ShieldCheck className="h-4 w-4" />
            Security &amp; Multi-Tenancy
          </div>
          <p className="mt-2 text-sm font-semibold text-[#1a211e]">
            HS256 JWT + Scoped API Keys + RLS
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5c6660]">
            Supports Bearer JWT sessions, SHA-256 hashed <span className="font-mono">X-API-Key</span> tokens, 6-role RBAC enforcement, and PostgreSQL Row-Level Security (<span className="font-mono">rls_migration.sql</span>).
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Core REST &amp; SSE Endpoints"
          subtitle="Routed via Vercel multi-service rewrites (/api/* → FastAPI)"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e4dfd5] uppercase text-[#5c6660]">
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 px-4">Endpoint</th>
                <th className="py-2 px-4">Auth</th>
                <th className="py-2 pl-4">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeeae1]">
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold text-[#2d6a4f]">POST</td>
                <td className="py-2.5 px-4 font-mono">/api/v1/auth/login</td>
                <td className="py-2.5 px-4 text-[#5c6660]">Public</td>
                <td className="py-2.5 pl-4 text-[#1a211e]">Issues signed HS256 JWT for tenant &amp; role session</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold text-[#2d6a4f]">POST</td>
                <td className="py-2.5 px-4 font-mono">/api/v1/predict</td>
                <td className="py-2.5 px-4 text-[#5c6660]">JWT / API Key</td>
                <td className="py-2.5 pl-4 text-[#1a211e]">Real-time booking probability &amp; hashed-PII audit log</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold text-[#2d6a4f]">POST</td>
                <td className="py-2.5 px-4 font-mono">/api/v1/batch-predict</td>
                <td className="py-2.5 px-4 text-[#5c6660]">JWT / API Key</td>
                <td className="py-2.5 pl-4 text-[#1a211e]">Async CSV cohort scoring &amp; downloadable results</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold text-[#1f5e5b]">GET</td>
                <td className="py-2.5 px-4 font-mono">/api/v1/telemetry/live-radar</td>
                <td className="py-2.5 px-4 text-[#5c6660]">Tenant Scoped</td>
                <td className="py-2.5 pl-4 text-[#1a211e]">Server-Sent Events (SSE) real-time intent stream</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold text-[#1f5e5b]">GET</td>
                <td className="py-2.5 px-4 font-mono">/api/v1/audit-logs</td>
                <td className="py-2.5 px-4 text-[#5c6660]">JWT / API Key</td>
                <td className="py-2.5 pl-4 text-[#1a211e]">Searchable prediction audit trail by route &amp; tier</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold text-[#b0722b]">CRUD</td>
                <td className="py-2.5 px-4 font-mono">/api/v1/api-keys</td>
                <td className="py-2.5 px-4 text-[#5c6660]">Admin / Eng</td>
                <td className="py-2.5 pl-4 text-[#1a211e]">Create, list, and revoke workspace API keys</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Production Persistence Checklist (Vercel + Managed Postgres)"
          subtitle="Required environment variables for permanent multi-tenant storage"
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <div className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-4">
            <p className="flex items-center gap-1.5 font-semibold text-[#1a211e]">
              <Database className="h-4 w-4 text-[#1f5e5b]" />
              1. Set DATABASE_URL in Vercel
            </p>
            <p className="mt-1 text-[#5c6660]">
              Point <span className="font-mono text-[#1a211e]">DATABASE_URL</span> to a Neon or Supabase Postgres instance so API keys, campaign rules, and audit logs persist across serverless cold starts.
            </p>
          </div>
          <div className="rounded-xl border border-[#e4dfd5] bg-[#f7f4ed] p-4">
            <p className="flex items-center gap-1.5 font-semibold text-[#1a211e]">
              <Layers className="h-4 w-4 text-[#1f5e5b]" />
              2. Set JWT_SECRET &amp; Apply RLS
            </p>
            <p className="mt-1 text-[#5c6660]">
              Set a strong random <span className="font-mono text-[#1a211e]">JWT_SECRET</span> in Vercel and run <span className="font-mono text-[#1a211e]">backend/app/db/rls_migration.sql</span> on Postgres to enforce database-level tenant isolation.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
