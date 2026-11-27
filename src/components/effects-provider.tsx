"use client";

import { MotionConfig } from "motion/react";
import { useTheme } from "next-themes";
import { Toaster } from "sonner";
import ClickSpark from "@/components/ui/click-spark";

/** Page-wide effects: motion preferences, click sparks and success toasts. */
export default function EffectsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { resolvedTheme } = useTheme();
  return (
    <MotionConfig reducedMotion="user">
      <ClickSpark />
      {children}
      <Toaster
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        position="bottom-center"
        toastOptions={{ className: "fx-toast" }}
      />
    </MotionConfig>
  );
}
