"use client";

// shadcn/ui — Dialog on Radix primitives (focus handling, Escape, scroll lock, aria),
// animated with motion so the exit can fade out before unmounting.
import { Dialog as RadixDialog } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

export const Dialog = RadixDialog.Root;
export const DialogTitle = RadixDialog.Title;
export const DialogDescription = RadixDialog.Description;

// Gentle in (ease-out cubic, no snap) and a slower, softer fade on the way out.
const enter = { duration: 0.6, ease: [0.33, 1, 0.68, 1] } as const;
const leave = { duration: 0.7, ease: [0.4, 0, 0.2, 1] } as const;

export function DialogContent({
  open,
  children,
  className,
  ...props
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
} & Omit<
  React.ComponentProps<typeof RadixDialog.Content>,
  "asChild" | "forceMount" | "children"
>) {
  return (
    <AnimatePresence>
      {open && (
        <RadixDialog.Portal forceMount>
          <RadixDialog.Overlay asChild forceMount>
            <motion.div
              className="fx-dialog-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: enter }}
              exit={{ opacity: 0, transition: leave }}
            />
          </RadixDialog.Overlay>
          <div className="fx-dialog-position">
            <RadixDialog.Content asChild forceMount {...props}>
              <motion.div
                className={cn("fx-dialog", className)}
                initial={{ opacity: 0, scale: 0.96, y: 16, filter: "blur(6px)" }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  filter: "blur(0px)",
                  transition: enter,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.985,
                  y: -6,
                  filter: "blur(3px)",
                  transition: leave,
                }}
              >
                {children}
              </motion.div>
            </RadixDialog.Content>
          </div>
        </RadixDialog.Portal>
      )}
    </AnimatePresence>
  );
}
