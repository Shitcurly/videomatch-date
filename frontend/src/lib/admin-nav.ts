import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  FolderOpen,
  ImageIcon,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Scale,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  keywords?: string[];
  description?: string;
};

export const ADMIN_NAV: AdminNavItem[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    keywords: ["home", "overview", "metrics", "kpi"],
    description: "Operations snapshot and KPI rollups",
  },
  {
    href: "/admin/moderation",
    label: "Reports",
    icon: Shield,
    keywords: ["moderation", "safety", "queue", "reports"],
    description: "Safety report triage queue",
  },
  {
    href: "/admin/moderation/cases",
    label: "Cases",
    icon: FolderOpen,
    keywords: ["case", "moderation", "unified"],
    description: "Unified moderation cases",
  },
  {
    href: "/admin/moderation/photos",
    label: "Photo review",
    icon: ImageIcon,
    keywords: ["media", "avatar", "verification", "photos"],
    description: "Avatar and intro reel verification",
  },
  {
    href: "/admin/moderation/ai",
    label: "AI queue",
    icon: Sparkles,
    keywords: ["ai", "scam", "spam", "toxicity", "moderation"],
    description: "Heuristic content moderation flags",
  },
  {
    href: "/admin/fraud",
    label: "Fraud intel",
    icon: ShieldAlert,
    keywords: ["fraud", "multi-account", "ip", "clusters"],
    description: "Shared IP and linked account detection",
  },
  {
    href: "/admin/support/tickets",
    label: "Support",
    icon: LifeBuoy,
    keywords: ["tickets", "help", "customer"],
    description: "Customer support ticket queue",
  },
  {
    href: "/admin/appeals",
    label: "Appeals",
    icon: Scale,
    keywords: ["account", "ban", "suspend", "appeal"],
    description: "Account appeal resolutions",
  },
  {
    href: "/admin/users",
    label: "Users",
    icon: Users,
    keywords: ["search", "members", "accounts", "360"],
    description: "Search and manage user accounts",
  },
  {
    href: "/admin/billing",
    label: "Billing",
    icon: CreditCard,
    keywords: ["payments", "stripe", "refunds", "bookings"],
    description: "Themed event payments and refunds",
  },
  {
    href: "/admin/themed-events",
    label: "Themed Events",
    icon: Video,
    keywords: ["themed event", "rooms", "occurrences", "video", "schedule"],
    description: "Manage themed event series and room sessions",
  },
  {
    href: "/admin/audit",
    label: "Audit log",
    icon: ScrollText,
    keywords: ["history", "actions", "compliance"],
    description: "Admin action audit trail",
  },
  {
    href: "/admin/security",
    label: "Security",
    icon: KeyRound,
    keywords: ["mfa", "2fa", "totp"],
    description: "MFA and admin security settings",
  },
];

export const ADMIN_QUICK_LINKS: AdminNavItem[] = [
  {
    href: "/admin/users?status=shadowbanned",
    label: "Shadowbanned users",
    icon: Users,
    keywords: ["shadowban", "restricted"],
  },
  {
    href: "/admin/users?status=suspended",
    label: "Suspended users",
    icon: Users,
    keywords: ["suspend", "banned"],
  },
  {
    href: "/admin/moderation?status=open",
    label: "Open reports",
    icon: Shield,
    keywords: ["p0", "urgent"],
  },
];

export function adminPageTitle(pathname: string): string {
  const exact = ADMIN_NAV.find((item) => item.href === pathname);
  if (exact) return exact.label;

  const nested = ADMIN_NAV.find(
    (item) => item.href !== "/admin/moderation" && pathname.startsWith(`${item.href}/`),
  );
  if (nested) return nested.label;

  if (pathname.startsWith("/admin/users/")) return "User detail";
  if (pathname === "/admin/moderation") return "Reports";
  if (pathname.startsWith("/admin/moderation/ai")) return "AI queue";
  if (pathname.startsWith("/admin/support")) return "Support";
  if (pathname.startsWith("/admin/fraud")) return "Fraud intel";
  if (pathname.startsWith("/admin/themed-events")) return "Themed Events";

  return "Admin";
}

export function isAdminNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/admin/moderation") return pathname === "/admin/moderation";
  return pathname.startsWith(`${href}/`);
}
