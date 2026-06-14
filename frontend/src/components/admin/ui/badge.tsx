import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "success" | "warning" | "danger" | "muted" | "info";

const variants: Record<BadgeVariant, string> = {
  default: "bg-slate-800 text-slate-200",
  success: "bg-emerald-500/20 text-emerald-300",
  warning: "bg-amber-500/20 text-amber-300",
  danger: "bg-red-500/20 text-red-300",
  muted: "bg-slate-700/80 text-slate-400",
  info: "bg-sky-500/20 text-sky-300",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function userStatusBadgeVariant(
  status: string,
): BadgeVariant {
  switch (status) {
    case "active":
      return "success";
    case "suspended":
      return "warning";
    case "banned":
      return "danger";
    case "shadowbanned":
      return "info";
    default:
      return "muted";
  }
}

export function priorityBadgeVariant(priority: string): BadgeVariant {
  switch (priority) {
    case "P0":
      return "danger";
    case "P1":
      return "warning";
    case "P2":
      return "info";
    default:
      return "muted";
  }
}

export function appealStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "open":
      return "warning";
    case "approved":
      return "success";
    case "denied":
      return "danger";
    default:
      return "muted";
  }
}

export function caseStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "open":
      return "warning";
    case "in_review":
      return "info";
    case "actioned":
      return "success";
    case "dismissed":
      return "muted";
    case "escalated":
      return "danger";
    default:
      return "muted";
  }
}

export function riskBandBadgeVariant(band: string): BadgeVariant {
  switch (band) {
    case "critical":
      return "danger";
    case "high":
      return "warning";
    case "medium":
      return "info";
    default:
      return "success";
  }
}
