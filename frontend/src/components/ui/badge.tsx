import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Badge({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-accent-soft/60 px-3 py-1 text-xs font-medium tracking-wide text-ink",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
