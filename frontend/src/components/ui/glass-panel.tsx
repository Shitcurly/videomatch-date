import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function GlassPanel({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("glass-panel rounded-2xl", className)} {...props}>
      {children}
    </div>
  );
}
