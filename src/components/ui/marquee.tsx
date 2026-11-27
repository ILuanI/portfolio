// Magic UI — Marquee: an endless, pausable strip built from duplicated tracks.
import { cn } from "@/lib/utils";

export default function Marquee({
  children,
  reverse = false,
  className,
  duration = "40s",
}: {
  children: React.ReactNode;
  reverse?: boolean;
  className?: string;
  duration?: string;
}) {
  return (
    <div
      className={cn("fx-marquee", reverse && "is-reverse", className)}
      style={{ "--marquee-duration": duration } as React.CSSProperties}
    >
      {[0, 1].map((copy) => (
        <div
          key={copy}
          className="fx-marquee-track"
          aria-hidden={copy === 1 ? true : undefined}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
