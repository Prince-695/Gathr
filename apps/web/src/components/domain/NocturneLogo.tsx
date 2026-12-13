import { cn } from "@/lib/utils";

export function NocturneLogo({
  className,
  showSubtext = false,
}: {
  className?: string;
  showSubtext?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#C6F36A]/35 bg-[#121722] shadow-[0_0_20px_-8px_rgba(198,243,106,0.65)]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[#C6F36A]"
        >
          <path
            d="M4 19V5L13.5 16.5V5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="17" r="2.5" fill="currentColor" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-display text-base font-bold tracking-[0.18em] text-[#F5F3EE]">
          NOCTURNE
        </span>
        {showSubtext && (
          <span className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#697181]">
            Curated Live Culture
          </span>
        )}
      </div>
    </div>
  );
}
