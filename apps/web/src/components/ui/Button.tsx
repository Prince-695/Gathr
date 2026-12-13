import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 cursor-pointer disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-[#C6F36A] focus-visible:outline-offset-2",
  {
    variants: {
      variant: {
        primary:
          "bg-[#C6F36A] text-[#08090D] hover:bg-[#A6E85B] shadow-[0_0_24px_-8px_rgba(198,243,106,0.5)] font-semibold",
        secondary:
          "bg-[#191F2B] text-[#F5F3EE] border border-white/[0.1] hover:bg-[#222938] hover:border-white/[0.18]",
        outline:
          "bg-transparent text-[#F5F3EE] border border-white/[0.14] hover:border-[#C6F36A]/60 hover:text-[#C6F36A]",
        ghost:
          "bg-transparent text-[#A1A7B4] hover:text-[#F5F3EE] hover:bg-white/[0.06]",
        danger:
          "bg-[#F16D76]/15 text-[#F16D76] border border-[#F16D76]/30 hover:bg-[#F16D76] hover:text-[#08090D] font-semibold",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-lg",
        md: "h-10 px-4 text-sm rounded-xl",
        lg: "h-12 px-6 text-sm rounded-xl",
        icon: "h-9 w-9 rounded-xl p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, isLoading = false, children, disabled, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export interface IconButtonProps extends Omit<ButtonProps, "size"> {
  label: string;
  size?: "sm" | "md" | "lg";
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, size = "md", className, ...props }, ref) => {
    const dim = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
    return (
      <Button
        ref={ref}
        variant={props.variant ?? "ghost"}
        size="icon"
        aria-label={label}
        title={label}
        className={cn(dim, className)}
        {...props}
      />
    );
  },
);
IconButton.displayName = "IconButton";
