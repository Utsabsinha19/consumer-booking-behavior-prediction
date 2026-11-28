"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Layers, Plane, Radio, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Model Performance", icon: BarChart3 },
  { href: "/radar", label: "Live Radar", icon: Radio },
  { href: "/simulator", label: "Scenario Simulator", icon: Activity },
  { href: "/batch", label: "Batch Scoring", icon: Layers },
  { href: "/governance", label: "Drift & Campaigns", icon: ShieldCheck },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4dfd5] bg-[#fcfbf8]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f5e5b]/10 text-[#1f5e5b] ring-1 ring-[#1f5e5b]/20">
            <Plane className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-[#1a211e]">
              AeroIntent Intelligence
            </h1>
            <p className="text-xs text-[#5c6660]">
              Consumer Booking Behavior Prediction
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-all",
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
      </div>
    </header>
  );
}
