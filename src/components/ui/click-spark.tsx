"use client";

// React Bits — ClickSpark: every click releases a small burst of sparks.
import { useEffect, useRef } from "react";
import { cssVar, prefersReducedMotion } from "@/lib/utils";

type Spark = { x: number; y: number; angle: number; start: number };

export default function ClickSpark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let sparks: Spark[] = [];
    let frame = 0;
    const duration = 420;

    function resize() {
      const ratio = window.devicePixelRatio || 1;
      canvas!.width = window.innerWidth * ratio;
      canvas!.height = window.innerHeight * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function draw(now: number) {
      context!.clearRect(0, 0, window.innerWidth, window.innerHeight);
      context!.strokeStyle = cssVar("--accent", "#bdfb1f");
      context!.lineWidth = 2;
      sparks = sparks.filter((spark) => {
        const progress = (now - spark.start) / duration;
        if (progress >= 1) return false;
        const eased = progress * (2 - progress);
        const distance = eased * 26;
        const length = 10 * (1 - eased);
        const x1 = spark.x + distance * Math.cos(spark.angle);
        const y1 = spark.y + distance * Math.sin(spark.angle);
        context!.beginPath();
        context!.moveTo(x1, y1);
        context!.lineTo(
          x1 + length * Math.cos(spark.angle),
          y1 + length * Math.sin(spark.angle),
        );
        context!.stroke();
        return true;
      });
      frame = sparks.length ? requestAnimationFrame(draw) : 0;
    }

    function click(event: PointerEvent) {
      if (prefersReducedMotion()) return;
      const start = performance.now();
      for (let i = 0; i < 8; i++) {
        sparks.push({
          x: event.clientX,
          y: event.clientY,
          angle: (Math.PI * 2 * i) / 8,
          start,
        });
      }
      if (!frame) frame = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", click);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", click);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] size-full"
    />
  );
}
