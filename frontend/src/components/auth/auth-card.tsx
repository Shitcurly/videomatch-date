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
  compact,
  noMotion,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
  center?: boolean;
  compact?: boolean;
  noMotion?: boolean;
  className?: string;
}) {
  const motionProps = noMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 } };

  return (
    <motion.article
      {...motionProps}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "auth-card w-full rounded-3xl",
        compact ? "p-5 sm:p-6" : "p-8 sm:p-10",
        wide ? "max-w-lg" : "max-w-md",
        center && "text-center",
        className,
      )}
    >
      <header className={cn(compact ? "mb-4" : "mb-8", center && "mx-auto max-w-sm")}>
        <h1
          className={cn(
            "font-display leading-tight tracking-tight text-[var(--auth-text)]",
            compact ? "text-2xl sm:text-[1.65rem]" : "text-[1.75rem] sm:text-3xl",
          )}
        >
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
