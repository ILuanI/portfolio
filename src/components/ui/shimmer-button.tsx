// Magic UI — ShimmerButton: a light sweep circles the edge of the button.
import { cn } from "@/lib/utils";

export const shimmerClasses =
  "fx-shimmer group relative inline-flex min-h-12 items-center justify-center gap-3 overflow-hidden rounded-full px-6 text-sm font-semibold text-on-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export function ShimmerLayers() {
  return (
    <>
      <span aria-hidden="true" className="fx-shimmer-spark" />
      <span aria-hidden="true" className="fx-shimmer-fill" />
    </>
  );
}

export default function ShimmerLink({
  className,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={cn(shimmerClasses, className)} {...props}>
      <ShimmerLayers />
      <span className="relative z-10 inline-flex items-center gap-3">
        {children}
      </span>
    </a>
  );
}
