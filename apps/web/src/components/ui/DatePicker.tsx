import * as React from "react";
import { Input, type InputProps } from "./Input";
import { cn } from "@/lib/utils";

export interface DatePickerProps extends Omit<InputProps, "type"> {
  mode?: "date" | "datetime-local";
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, mode = "date", ...props }, ref) => (
    <Input
      ref={ref}
      type={mode}
      className={cn("[color-scheme:dark]", className)}
      {...props}
    />
  ),
);
DatePicker.displayName = "DatePicker";
