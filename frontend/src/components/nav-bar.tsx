"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  KeyRound,
  Layers,
  Plane,
  Radio,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TENANT_OPTIONS, useWorkspace } from "@/components/workspace-provider";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: BarChart3 },
  { href: "/radar", label: "Live Radar", icon: Radio },
  { href: "/simulator", label: "Simulator", icon: Activity },
  { href: "/batch", label: "Batch Scoring", icon: Layers },
  { href: "/governance", label: "Governance", icon: ShieldCheck },
  { href: "/settings", label: "Settings & API", icon: KeyRound },
];

export function NavBar() {
  const pathname = usePathname();
  const { tenantId, setTenantId, role, userName, isAuthenticated, openAuthModal } =
    useWorkspace();

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4dfd5] bg-[#fcfbf8]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f5e5b]/10 text-[#1f5e5b] ring-1 ring-[#1f5e5b]/20">
            <Plane className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-[#1a211e]">
                AeroIntent Intelligence
              </h1>
              <span className="rounded-full bg-[#e6f0ec] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1f5e5b]">
                Enterprise
              </span>
            </div>
            <p className="text-[11px] text-[#5c6660]">
              Consumer Booking Behavior Prediction
            </p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                  active
                    ? "bg-[#1f5e5b] text-[#fcfbf8] shadow-sm"
                    : "text-[#5c6660] hover:bg-[#f0ece3] hover:text-[#1a211e]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-xl border border-[#dfd9ce] bg-[#f7f4ed] px-2.5 py-1.5 xl:flex">
            <Building2 className="h-3.5 w-3.5 text-[#1f5e5b]" />
            <select
              aria-label="Active Airline Tenant"
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              className="bg-transparent text-xs font-medium text-[#1a211e] focus:outline-none"
            >
              {TENANT_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={openAuthModal}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dfd9ce] bg-[#fcfbf8] px-3 py-1.5 text-xs font-medium text-[#1a211e] shadow-sm transition hover:border-[#1f5e5b]/40 hover:bg-[#f7f4ed]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#2d6a4f]" />
            <span className="max-w-[110px] truncate">
              {isAuthenticated ? userName : "Sign In"}
            </span>
            <span className="rounded bg-[#f0ece3] px-1.5 py-0.5 text-[10px] font-semibold text-[#5c6660]">
              {role}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
