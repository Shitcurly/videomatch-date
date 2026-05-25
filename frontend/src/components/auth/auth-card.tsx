"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
  wide,
  center,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
  center?: boolean;
  className?: string;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "auth-card w-full rounded-3xl p-8 sm:p-10",
        wide ? "max-w-lg" : "max-w-md",
        center && "text-center",
        className,
      )}
    >
      <header className={cn("mb-8", center && "mx-auto max-w-sm")}>
        <h1 className="font-display text-[1.75rem] leading-tight tracking-tight text-[var(--auth-text)] sm:text-3xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--auth-text-muted)]">
            {subtitle}
          </p>
        ) : null}
      </header>

      {children}

      {footer ? (
        <footer className="mt-8 border-t border-[var(--auth-border)] pt-6 text-sm text-[var(--auth-text-muted)]">
          {footer}
        </footer>
      ) : null}
    </motion.article>
  );
}
