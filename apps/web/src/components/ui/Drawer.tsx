import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;

export function DrawerContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-sm" />
      <DialogPrimitive.Content
        className={cn(
          "fixed right-0 top-0 z-[60] flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0D1017] p-6 text-[#F5F3EE] shadow-2xl overflow-y-auto",
          className,
        )}
        {...props}
      >
        <DialogPrimitive.Close
          aria-label="Close drawer"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#A1A7B4] hover:bg-white/[0.08] hover:text-[#F5F3EE]"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export const DrawerTitle = DialogPrimitive.Title;
export const DrawerDescription = DialogPrimitive.Description;
