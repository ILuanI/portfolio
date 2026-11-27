"use client";

// Aceternity UI — 3D Card Effect: the card tilts in perspective toward the pointer
// and children marked with `fx-tilt-layer` float above it.
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

export default function TiltCard({
  children,
  className,
  max = 8,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 60%)`;

  return (
    <div className="h-full [perspective:1100px]">
      <motion.div
        ref={ref}
        className={cn("relative [transform-style:preserve-3d]", className)}
        style={{ rotateX, rotateY }}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const rect = ref.current!.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          rotateY.set((px - 0.5) * max * 2);
          rotateX.set((0.5 - py) * max * 2);
          glareX.set(px * 100);
          glareY.set(py * 100);
        }}
        onPointerLeave={() => {
          rotateX.set(0);
          rotateY.set(0);
        }}
      >
        {children}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: glare }}
        />
      </motion.div>
    </div>
  );
}
