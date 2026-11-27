"use client";

// React Bits — SpotlightCard: a radial glow that follows the pointer inside the card.
import { useRef } from "react";
import { cn } from "@/lib/utils";

export default function SpotlightCard({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "article" | "li";
}) {
  const ref = useRef<HTMLElement>(null);
  return (
    <Tag
      ref={ref as never}
      className={cn("fx-spotlight-card", className)}
      onPointerMove={(event: React.PointerEvent<HTMLElement>) => {
        const rect = ref.current!.getBoundingClientRect();
        ref.current!.style.setProperty(
          "--spot-x",
          `${event.clientX - rect.left}px`,
        );
        ref.current!.style.setProperty(
          "--spot-y",
          `${event.clientY - rect.top}px`,
        );
      }}
    >
      {children}
    </Tag>
  );
}
