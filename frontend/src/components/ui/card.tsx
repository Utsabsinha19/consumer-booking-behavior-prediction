import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#e4dfd5] bg-[#fcfbf8] p-5 shadow-[0_1px_2px_rgba(26,33,30,0.03),0_8px_24px_-12px_rgba(26,33,30,0.06)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h3 className="text-base font-semibold tracking-tight text-[#1a211e]">{title}</h3>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-[#5c6660]">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
