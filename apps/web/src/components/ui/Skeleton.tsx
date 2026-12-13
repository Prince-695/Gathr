import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-gradient-to-r from-[#121722] via-[#191F2B] to-[#121722]",
        className,
      )}
      {...props}
    />
  );
}
