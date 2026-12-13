import * as React from "react";
import { Calendar } from "lucide-react";
import { Input, type InputProps } from "./Input";
import { cn } from "@/lib/utils";

export interface DatePickerProps extends Omit<InputProps, "type"> {
  mode?: "date" | "datetime-local";
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, mode = "date", ...props }, ref) => (
    <div className="relative w-full">
      <Calendar
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#697181]"
        aria-hidden="true"
      />
      <Input
        ref={ref}
        type={mode}
        className={cn("pl-10 [color-scheme:dark]", className)}
        {...props}
      />
    </div>
  ),
);
DatePicker.displayName = "DatePicker";
