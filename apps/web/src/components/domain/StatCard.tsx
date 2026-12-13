import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = false,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-[#121722] p-5 transition-colors",
        accent ? "border-[#C6F36A]/30 bg-[#121722]" : "border-white/[0.09]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#A1A7B4]">
          {label}
        </span>
        {icon && (
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-xl border",
              accent
                ? "border-[#C6F36A]/30 bg-[#C6F36A]/12 text-[#C6F36A]"
                : "border-white/[0.09] bg-[#191F2B] text-[#A1A7B4]",
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F5F3EE] tabular-nums">
        {value}
      </div>
      {hint && <p className="mt-1.5 text-xs text-[#697181]">{hint}</p>}
    </div>
  );
}
