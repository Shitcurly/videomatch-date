"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAV } from "@/lib/app-nav";
import { cn } from "@/lib/utils";

type AppNavLinksProps = {
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
};

export function AppNavLinks({
  className,
  linkClassName,
  onNavigate,
}: AppNavLinksProps) {
  const pathname = usePathname();

  return (
    <nav className={className}>
      {APP_NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={cn(
            "text-sm transition-colors",
            pathname === item.href ||
              pathname.startsWith(item.href + "/") ||
              (item.href === "/messages" && pathname === "/matches")
              ? "font-medium text-ink"
              : "text-ink-muted hover:text-ink",
            linkClassName,
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
