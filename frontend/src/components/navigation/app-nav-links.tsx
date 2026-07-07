"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAV, isNavItemActive } from "@/lib/app-nav";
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
      {APP_NAV.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "text-sm transition-colors",
              active ? "font-medium text-ink" : "text-ink-muted hover:text-ink",
              linkClassName,
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
