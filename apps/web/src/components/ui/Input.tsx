import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "text-xs font-medium uppercase tracking-[0.08em] text-[#A1A7B4] select-none",
      className,
    )}
    {...props}
  />
));
Label.displayName = "Label";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={error ? "true" : undefined}
      className={cn(
        "flex h-10 w-full rounded-xl border bg-[#0D1017] px-3.5 py-2 text-sm text-[#F5F3EE] placeholder:text-[#697181] transition-colors",
        "border-white/[0.1] hover:border-white/[0.18] focus:border-[#C6F36A] focus:outline-none focus:ring-2 focus:ring-[#C6F36A]/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        error && "border-[#F16D76] focus:border-[#F16D76] focus:ring-[#F16D76]/20",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={error ? "true" : undefined}
      className={cn(
        "flex min-h-[104px] w-full rounded-xl border bg-[#0D1017] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#697181] transition-colors",
        "border-white/[0.1] hover:border-white/[0.18] focus:border-[#C6F36A] focus:outline-none focus:ring-2 focus:ring-[#C6F36A]/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        error && "border-[#F16D76] focus:border-[#F16D76] focus:ring-[#F16D76]/20",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export interface SearchInputProps extends Omit<InputProps, "type"> {
  onClear?: () => void;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, value, onClear, ...props }, ref) => {
    const hasValue = typeof value === "string" ? value.length > 0 : Boolean(value);
    return (
      <div className="relative w-full">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#697181]"
          aria-hidden="true"
        />
        <Input
          ref={ref}
          type="search"
          value={value}
          className={cn("pl-10 pr-9", className)}
          {...props}
        />
        {hasValue && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#A1A7B4] hover:bg-white/[0.08] hover:text-[#F5F3EE]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";
