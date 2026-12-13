import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.07em] transition-colors",
  {
    variants: {
      variant: {
        neutral: "border-white/[0.1] bg-white/[0.05] text-[#A1A7B4]",
        lime: "border-[#C6F36A]/35 bg-[#C6F36A]/12 text-[#C6F36A]",
        success: "border-[#38C98B]/35 bg-[#38C98B]/12 text-[#38C98B]",
        warning: "border-[#F5B94C]/35 bg-[#F5B94C]/12 text-[#F5B94C]",
        danger: "border-[#F16D76]/35 bg-[#F16D76]/12 text-[#F16D76]",
        info: "border-[#79AFFF]/35 bg-[#79AFFF]/12 text-[#79AFFF]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
