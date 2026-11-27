"use client";

// React Bits — BlurText: letters arrive one by one out of a soft blur.
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export default function BlurText({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={cn("inline-block", className)} aria-label={text}>
      {Array.from(text).map((letter, index) => (
        <motion.span
          key={index}
          aria-hidden="true"
          className="inline-block whitespace-pre"
          initial={{ opacity: 0, filter: "blur(10px)", y: 12 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          transition={{
            delay: delay + index * 0.035,
            duration: 0.55,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {letter}
        </motion.span>
      ))}
    </span>
  );
}
