import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;

export interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: "right" | "left" | "bottom";
}

const SIDE_CLASSES: Record<"right" | "left" | "bottom", string> = {
  right:
    "inset-y-0 right-0 h-full w-80 max-w-[88vw] border-l border-slate-200 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
  left:
    "inset-y-0 left-0 h-full w-80 max-w-[88vw] border-r border-slate-200 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
  bottom:
    "inset-x-0 bottom-0 max-h-[88dvh] w-full rounded-t-2xl border-t border-slate-200 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
};

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  SheetContentProps
>(({ className, children, side = "right", ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px]" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed z-50 bg-white shadow-xl focus:outline-none overflow-y-auto",
        SIDE_CLASSES[side],
        className,
      )}
      {...props}
    >
      {side === "bottom" && (
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300"
        />
      )}
      {children}
      <DialogPrimitive.Close
        aria-label="Close panel"
        className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      >
        <X className="h-4 w-4" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
SheetContent.displayName = "SheetContent";
