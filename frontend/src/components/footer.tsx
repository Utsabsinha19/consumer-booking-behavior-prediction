"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, BookOpen, KeyRound, ShieldCheck } from "lucide-react";
import { fetchHealthStatus } from "@/lib/api-client";
import { useWorkspace } from "@/components/workspace-provider";

export function Footer() {
  const { tenantId, role } = useWorkspace();
  const { data: health, isError } = useQuery({
    queryKey: ["system-health"],
    queryFn: fetchHealthStatus,
    refetchInterval: 30000,
    retry: 1,
  });

  const healthy = Boolean(health?.model_loaded && health?.status === "healthy");

  return (
    <footer className="mt-12 border-t border-[#e4dfd5] bg-[#fcfbf8]/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-[#5c6660]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd9ce] bg-[#f7f4ed] px-2.5 py-1 font-medium text-[#1a211e]">
            <span
              className={`h-2 w-2 rounded-full ${
                isError
                  ? "bg-[#b44c43]"
                  : healthy
                  ? "bg-[#2d6a4f]"
                  : "animate-pulse bg-[#b0722b]"
              }`}
            />
            {isError
              ? "API Reconnecting"
              : healthy
              ? `Operational · ${health?.model_version || "v1"}`
              : "Warming ML Engine..."}
          </span>

          <span className="hidden sm:inline text-[#858e88]">|</span>
          <span className="font-mono text-[11px] text-[#5c6660]">
            Workspace: {tenantId} · Role: {role}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/settings"
            className="inline-flex items-center gap-1 hover:text-[#1f5e5b]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            API Keys &amp; Quota
          </Link>
          <Link
            href="/governance"
            className="inline-flex items-center gap-1 hover:text-[#1f5e5b]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Governance &amp; SLA
          </Link>
          <a
            href="/api/v1/health"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1f5e5b]"
          >
            <Activity className="h-3.5 w-3.5" />
            Health JSON
          </a>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1 hover:text-[#1f5e5b]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Architecture &amp; Docs
          </Link>
        </div>
      </div>
    </footer>
  );
}
