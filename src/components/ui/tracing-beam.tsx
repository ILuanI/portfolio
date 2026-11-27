"use client";

// Aceternity UI — TracingBeam: a beam that fills down the timeline as you scroll,
// with a glowing head marking the current reading position.
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

export default function TracingBeam({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 70%", "end 60%"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 40 });
  const headTop = useTransform(progress, (value) => `${value * 100}%`);

  return (
    <div ref={ref} className={cn("fx-beam relative", className)}>
      <div aria-hidden="true" className="fx-beam-rail">
        <motion.span className="fx-beam-fill" style={{ scaleY: progress }} />
        <motion.span className="fx-beam-head" style={{ top: headTop }} />
      </div>
      {children}
    </div>
  );
}
