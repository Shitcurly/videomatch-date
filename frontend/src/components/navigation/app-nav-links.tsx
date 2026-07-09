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
    <nav className={className} aria-label="Primary">
      {APP_NAV.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative text-sm transition-colors duration-300 ease-[var(--ease-premium)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-full",
              active ? "font-medium text-ink" : "text-ink-muted hover:text-ink",
              linkClassName,
            )}
          >
            {item.label}
            {active && (
              <span
                className="absolute -bottom-1 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-accent"
                aria-hidden
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
