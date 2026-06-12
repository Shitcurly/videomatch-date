"use client";

import { Check, CheckCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type MessageDeliveryTicksProps = {
  read?: boolean;
  pending?: boolean;
  failed?: boolean;
  className?: string;
  size?: number;
};

export function MessageDeliveryTicks({
  read = false,
  pending = false,
  failed = false,
  className,
  size = 14,
}: MessageDeliveryTicksProps) {
  if (failed) return null;

  if (pending) {
    return (
      <Loader2
        size={size - 2}
        className={cn("animate-spin opacity-70", className)}
        aria-label="Sending"
      />
    );
  }

  if (read) {
    return (
      <CheckCheck
        size={size}
        className={cn("opacity-90", className)}
        aria-label="Read"
      />
    );
  }

  return (
    <Check size={size} className={cn("opacity-70", className)} aria-label="Sent" />
  );
}
